"""Consulta el calendario de @heragine sin conectarse a Instagram (Python 3.9+)."""
import argparse
import hashlib
import json
from datetime import datetime
from pathlib import Path
from zoneinfo import ZoneInfo

ROOT = Path(__file__).resolve().parent
TZ = ZoneInfo("Europe/Madrid")
STATES = {"pendiente","revision","aprobada","en_envio","programada","publicada"}

def require(ok, message):
    if not ok:
        raise ValueError(message)

def date(value):
    dt = datetime.fromisoformat(value)
    require(dt.tzinfo and dt.astimezone(TZ).isoformat(timespec="minutes") == value,
            "Usar fecha y hora de Madrid con su desfase UTC, sin segundos")
    return dt

def fingerprint(p):
    paths = [*p["medios"], p["texto"]]
    if p.get("portada_reel"):
        paths.append(p["portada_reel"])
    if not p["medios"] or not p["texto"]:
        return None
    h = hashlib.sha256()
    for name in paths:
        path = (ROOT / name).resolve()
        require(path.is_relative_to(ROOT) and path.is_file() and path.stat().st_size, f"Falta {name}")
        h.update(name.encode()+b"\0"+hashlib.sha256(path.read_bytes()).digest())
    h.update(json.dumps([p[k] for k in ("id","formato","revisa","fecha")],ensure_ascii=False).encode())
    return h.hexdigest()

def validate(q):
    require(q["cuenta"]=="@heragine" and q["zona"]==TZ.key and type(q["activo"]) is bool, "Configuración inválida")
    ids=set()
    last=None
    for i,p in enumerate(q["publicaciones"],1):
        key=p["id"]
        require(isinstance(p["pendientes"],list) and key and key not in ids and p["orden"]==i and p["estado"] in STATES, f"Orden, ID o estado inválido en {i}")
        ids.add(key)
        if p["estado"]=="publicada" and key!="presentacion":
            require(p.get("instagram_id"), "Falta el identificador de Instagram de "+key)
        if p["fecha"]:
            dt=date(p["fecha"])
            require(last is None or dt>last, f"Fecha fuera de orden en {key}")
            last=dt
        m=p["medios"]
        f=p["formato"]
        require(f in ("carrusel","reel","foto") and len(set(m))==len(m), key)
        if p["estado"] in ("pendiente","publicada"):
            continue
        require(m and p["texto"] and p["texto"].endswith(".txt"), "Faltan originales en "+key)
        if f=="carrusel":
            require(len(m)>=2 and [Path(x).stem for x in m]==[f"{i:02}" for i in range(1,len(m)+1)], "Orden de láminas incorrecto")
        else:
            require(len(m)==1, "Se espera un solo medio")
        ext=(".mp4",) if f=="reel" else (".jpg",".png",".jpeg")
        require(all(x.endswith(ext) and not x.startswith("perfil/") for x in m), "Formato o simulación incorrectos")
        digest=fingerprint(p)
        if p["estado"]!="revision":
            require(p["fecha"] and p["revision_sha256"]==digest==p["publica_sha256"] and not p["pendientes"], "Revisar autorizaciones y materiales de "+key)
    require(sum(p["estado"] in ("programada","en_envio") for p in q["publicaciones"])<=1, "Conciliar envíos abiertos")
    require(ids and all(set(p.get("requiere_producido",[])) <= ids-{p["id"]} for p in q["publicaciones"]), "Dependencia inválida")

def next_post(q,now):
    validate(q)
    result={"cuenta":q["cuenta"],"accion":"esperar"}
    items=q["publicaciones"]
    p=next((x for x in items if x["estado"]!="publicada"),None)
    if not p:
        return dict(result,accion="fin")
    reasons=list(p["pendientes"])
    digest=fingerprint(p)
    if any(x["estado"] in ("en_envio","programada") for x in items):
        reasons.append("Conciliar el envío abierto antes de continuar")
    if p.get("instagram_id"):
        reasons.append("Comprobar el identificador de Instagram existente")
    if not q["activo"]:
        reasons.append("Calendario inactivo")
    if p["estado"]!="aprobada":
        reasons.append("Estado: "+p["estado"])
    if not digest or digest!=p["revision_sha256"]:
        reasons.append("Revisión pendiente: "+p["revisa"])
    if not digest or digest!=p["publica_sha256"]:
        reasons.append("Falta el publica de Noza para esta versión")
    for x in items:
        if x["id"] in p.get("requiere_producido",[]) and x["estado"] not in ("aprobada","publicada") and (x["estado"]=="pendiente" or x["revision_sha256"]!=fingerprint(x)):
            reasons.append("Falta producir y revisar "+x["id"])
    if not p["fecha"]:
        reasons.append("Sin fecha confirmada")
    elif now<date(p["fecha"]):
        reasons.append("Aún no toca")
    elif now.astimezone(TZ).replace(second=0,microsecond=0)>date(p["fecha"]):
        reasons.append("Turno vencido. Reprogramar sin recuperar automáticamente")
    result.update(id=p["id"],fecha=p["fecha"],titulo=p["titulo"],motivos=reasons,sha256=digest)
    if not reasons:
        result.update(accion="verificar_en_instagram",medios=p["medios"],texto=p["texto"],portada_reel=p.get("portada_reel"))
    return result

if __name__=="__main__":
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--lista",action="store_true")
    args=parser.parse_args()
    q=json.loads((ROOT/"cola.json").read_text(encoding="utf-8"))
    validate(q)
    res=[dict(id=x["id"],fecha=x["fecha"],estado=x["estado"],sha256=fingerprint(x)) for x in q["publicaciones"]] if args.lista else next_post(q,datetime.now(TZ))
    print(json.dumps(res,ensure_ascii=False,indent=2))
