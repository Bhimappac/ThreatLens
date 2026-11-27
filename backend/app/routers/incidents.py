from fastapi import APIRouter, HTTPException
from pydantic import BaseModel
from typing import Optional
from app.database import get_db

router = APIRouter()


class IncidentCreate(BaseModel):
    title: str
    severity: str
    description: Optional[str] = ""
    alert_ids: Optional[list] = []


class IncidentUpdate(BaseModel):
    status: Optional[str] = None
    description: Optional[str] = None


@router.get("/incidents")
def list_incidents():
    conn = get_db()
    c = conn.cursor()
    c.execute("SELECT * FROM incidents ORDER BY created_at DESC")
    rows = [dict(r) for r in c.fetchall()]
    conn.close()
    return {"incidents": rows}


@router.post("/incidents")
def create_incident(body: IncidentCreate):
    conn = get_db()
    import json
    conn.execute(
        "INSERT INTO incidents (title, severity, description, alert_ids) VALUES (?,?,?,?)",
        (body.title, body.severity.upper(), body.description,
         json.dumps(body.alert_ids))
    )
    conn.commit()
    id_ = conn.execute("SELECT last_insert_rowid()").fetchone()[0]
    row = dict(conn.execute("SELECT * FROM incidents WHERE id=?", (id_,)).fetchone())
    conn.close()
    return {"incident": row}


@router.patch("/incidents/{id}")
def update_incident(id: int, body: IncidentUpdate):
    conn = get_db()
    if body.status:
        conn.execute(
            "UPDATE incidents SET status=?, updated_at=CURRENT_TIMESTAMP WHERE id=?",
            (body.status, id)
        )
    if body.description is not None:
        conn.execute(
            "UPDATE incidents SET description=?, updated_at=CURRENT_TIMESTAMP WHERE id=?",
            (body.description, id)
        )
    conn.commit()
    row = conn.execute("SELECT * FROM incidents WHERE id=?", (id,)).fetchone()
    conn.close()
    if not row:
        raise HTTPException(status_code=404, detail="Incident not found")
    return {"incident": dict(row)}


@router.delete("/incidents/{id}")
def delete_incident(id: int):
    conn = get_db()
    conn.execute("DELETE FROM incidents WHERE id=?", (id,))
    conn.commit()
    conn.close()
    return {"success": True}
