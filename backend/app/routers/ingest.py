import asyncio
import random
from datetime import datetime
from fastapi import APIRouter, WebSocket, WebSocketDisconnect, UploadFile, File
from app.database import get_db
from app.engine.rules import analyze_line
from app.engine.sample_data import get_sample_logs, detect_source, ALL_LOGS
from app.engine.ws_manager import manager

router = APIRouter()


def save_event(line, source):
    conn = get_db()
    conn.execute("INSERT INTO events (timestamp, source, raw_line) VALUES (?,?,?)",
                 (datetime.utcnow().isoformat(), source, line[:500]))
    conn.commit()
    conn.close()


def save_alert(alert, raw_line, timestamp):
    conn = get_db()
    conn.execute(
        """INSERT INTO alerts
           (timestamp, rule_id, rule_name, severity, description,
            source_ip, user, raw_line, mitre_technique, mitre_tactic,
            ground_truth, explanation)
           VALUES (?,?,?,?,?,?,?,?,?,?,?,?)""",
        (timestamp, alert["rule_id"], alert["rule_name"], alert["severity"],
         alert["description"], alert.get("source_ip", ""),
         alert.get("user", ""), raw_line[:500],
         alert["mitre_technique"], alert["mitre_tactic"],
         alert.get("ground_truth", "TP"),
         alert.get("explanation", ""))
    )
    conn.commit()
    id_ = conn.execute("SELECT last_insert_rowid()").fetchone()[0]
    conn.close()
    return id_


@router.websocket("/ws")
async def websocket_endpoint(websocket: WebSocket):
    await manager.connect(websocket)
    try:
        while True:
            await websocket.receive_text()
    except WebSocketDisconnect:
        manager.disconnect(websocket)


@router.post("/ingest/sample")
async def ingest_sample():
    logs = get_sample_logs()
    all_lines = logs["auth"] + logs["web"] + logs["process"]
    events_count = 0
    alerts_created = []
    for line in all_lines:
        source = detect_source(line)
        save_event(line, source)
        events_count += 1
        ts = datetime.utcnow().isoformat()
        for alert in analyze_line(line, source):
            aid = save_alert(alert, line, ts)
            alert_data = {**alert, "id": aid, "timestamp": ts, "raw_line": line}
            alerts_created.append(alert_data)
            await manager.broadcast({"type": "alert", "data": alert_data})
        await manager.broadcast({
            "type": "event",
            "data": {"source": source, "line": line[:120], "timestamp": ts}
        })
    return {"events": events_count, "alerts": len(alerts_created)}


@router.post("/ingest/upload")
async def ingest_upload(file: UploadFile = File(...)):
    content = await file.read()
    lines = content.decode("utf-8", errors="ignore").splitlines()
    source = detect_source(lines[0] if lines else "")
    events_count = 0
    alerts_created = []
    for line in lines:
        if not line.strip():
            continue
        save_event(line, source)
        events_count += 1
        ts = datetime.utcnow().isoformat()
        for alert in analyze_line(line, source):
            aid = save_alert(alert, line, ts)
            alert_data = {**alert, "id": aid, "timestamp": ts, "raw_line": line}
            alerts_created.append(alert_data)
            await manager.broadcast({"type": "alert", "data": alert_data})
        await manager.broadcast({
            "type": "event",
            "data": {"source": source, "line": line[:120], "timestamp": ts}
        })
    return {"events": events_count, "alerts": len(alerts_created)}


@router.post("/stream/start")
async def start_stream():
    async def _stream():
        for line in ALL_LOGS:
            source = detect_source(line)
            save_event(line, source)
            ts = datetime.utcnow().isoformat()
            for alert in analyze_line(line, source):
                aid = save_alert(alert, line, ts)
                await manager.broadcast({"type": "alert",
                    "data": {**alert, "id": aid, "timestamp": ts, "raw_line": line}})
            await manager.broadcast({
                "type": "event",
                "data": {"source": source, "line": line[:120], "timestamp": ts}
            })
            delay = random.uniform(1.0, 12.0)
            await asyncio.sleep(delay)

    asyncio.create_task(_stream())
    return {"status": "streaming"}