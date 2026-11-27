from fastapi import APIRouter, HTTPException
from pydantic import BaseModel
from typing import Optional
from app.database import get_db
from app.engine.ws_manager import manager
from datetime import datetime

router = APIRouter()


class ClassifyRequest(BaseModel):
    classification: str
    note: Optional[str] = ""


@router.get("/alerts")
def list_alerts(limit: int = 100, severity: str = None):
    conn = get_db()
    c = conn.cursor()
    if severity:
        c.execute("SELECT * FROM alerts WHERE severity=? ORDER BY created_at DESC LIMIT ?",
                  (severity.upper(), limit))
    else:
        c.execute("SELECT * FROM alerts ORDER BY created_at DESC LIMIT ?", (limit,))
    rows = [dict(r) for r in c.fetchall()]
    conn.close()
    return {"alerts": rows}


@router.get("/alerts/stats")
def alert_stats():
    conn = get_db()
    c = conn.cursor()
    c.execute("SELECT severity, COUNT(*) as count FROM alerts GROUP BY severity")
    by_severity = {r["severity"]: r["count"] for r in c.fetchall()}
    c.execute("SELECT COUNT(*) as total FROM alerts")
    total = c.fetchone()["total"]
    c.execute("SELECT COUNT(*) as total FROM events")
    events_total = c.fetchone()["total"]
    c.execute("""SELECT mitre_tactic, COUNT(*) as count FROM alerts
                 WHERE mitre_tactic IS NOT NULL AND mitre_tactic != ''
                 GROUP BY mitre_tactic ORDER BY count DESC""")
    tactics = [dict(r) for r in c.fetchall()]
    c.execute("""SELECT mitre_technique, rule_name, COUNT(*) as count FROM alerts
                 WHERE mitre_technique IS NOT NULL
                 GROUP BY mitre_technique ORDER BY count DESC LIMIT 10""")
    techniques = [dict(r) for r in c.fetchall()]
    c.execute("SELECT COUNT(*) as count FROM alerts WHERE classification_correct=1")
    correct = c.fetchone()["count"]
    c.execute("SELECT COUNT(*) as count FROM alerts WHERE classification_correct=0")
    wrong = c.fetchone()["count"]
    c.execute("SELECT COUNT(*) as count FROM alerts WHERE classification IS NOT NULL")
    classified = c.fetchone()["count"]
    conn.close()
    critical = by_severity.get("CRITICAL", 0)
    high = by_severity.get("HIGH", 0)
    score = min(100, critical * 20 + high * 10 + by_severity.get("MEDIUM", 0) * 3)
    return {
        "total_alerts": total,
        "total_events": events_total,
        "by_severity": by_severity,
        "threat_score": score,
        "tactics": tactics,
        "techniques": techniques,
        "correct": correct,
        "wrong": wrong,
        "classified": classified,
    }


@router.patch("/alerts/{id}/classify")
async def classify_alert(id: int, body: ClassifyRequest):
    if body.classification not in ("TP", "FP"):
        raise HTTPException(status_code=400, detail="classification must be TP or FP")

    conn = get_db()
    row = conn.execute("SELECT * FROM alerts WHERE id=?", (id,)).fetchone()
    if not row:
        conn.close()
        raise HTTPException(status_code=404, detail="Alert not found")

    alert = dict(row)
    ground_truth = alert.get("ground_truth") or None
    is_correct = None
    if ground_truth:
        is_correct = 1 if body.classification == ground_truth else 0

    conn.execute(
        """UPDATE alerts SET classification=?, classification_note=?,
           classification_correct=? WHERE id=?""",
        (body.classification, body.note or "", is_correct, id)
    )
    conn.commit()
    updated = dict(conn.execute("SELECT * FROM alerts WHERE id=?", (id,)).fetchone())
    conn.close()

    is_correct_bool = None
    if is_correct == 1:
        is_correct_bool = True
    elif is_correct == 0:
        is_correct_bool = False

    await manager.broadcast({
        "type": "classification",
        "data": {
            "alert_id": id,
            "classification": body.classification,
            "ground_truth": ground_truth,
            "is_correct": is_correct_bool,
            "rule_name": updated["rule_name"],
            "severity": updated["severity"],
            "explanation": updated.get("explanation", ""),
            "timestamp": datetime.utcnow().isoformat(),
        }
    })

    return {
        "alert": updated,
        "is_correct": is_correct_bool,
        "ground_truth": ground_truth,
        "explanation": updated.get("explanation", "")
    }


@router.delete("/alerts")
def clear_alerts():
    conn = get_db()
    conn.execute("DELETE FROM alerts")
    conn.execute("DELETE FROM events")
    conn.commit()
    conn.close()
    return {"success": True}