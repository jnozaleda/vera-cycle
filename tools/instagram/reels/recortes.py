"""Simula recortes centrados del vídeo y de la portada con FFmpeg."""
from pathlib import Path
import argparse
import subprocess as sp

parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument("video", type=Path)
parser.add_argument("portada", type=Path)
parser.add_argument("salida", type=Path)
parser.add_argument("--segundos", nargs="+", type=float)
args = parser.parse_args()
args.salida.mkdir(parents=True, exist_ok=True)

def probe(path, fields):
    return sp.check_output(["ffprobe","-v","error","-select_streams","v:0",
                            "-show_entries","stream="+fields,"-of","csv=p=0",str(path)],text=True).strip()

for path in [args.video,args.portada]:
    if probe(path,"width,height") != "1080,1920":
        parser.error(f"{path} debe medir 1080 × 1920")
duration = float(probe(args.video,"duration"))
times = args.segundos or [duration*i/8 for i in range(8)]
if not times or any(not 0 <= t < duration for t in times):
    parser.error("Los segundos deben estar dentro del vídeo")

def frame(path, second):
    return sp.check_output(["ffmpeg","-v","error","-i",str(path),"-ss",str(second),
                            "-frames:v","1","-pix_fmt","rgb24","-f","rawvideo","-"])

frames = [frame(args.portada,0)]+[frame(args.video,t) for t in times]
if any(len(f)!=1080*1920*3 for f in frames):
    parser.error("No se pudo leer uno de los fotogramas")
for name, height in [('9x16',1920),('4x5',1350),('1x1',1080)]:
    rows = (len(frames)+2)//3
    vf = f"crop=1080:{height}:0:{(1920-height)//2},scale=360:{height//3},tile=3x{rows}:padding=4:color=white"
    sp.run(["ffmpeg","-v","error","-y","-f","rawvideo","-pix_fmt","rgb24","-s","1080x1920",
            "-i","-","-vf",vf,"-frames:v","1","-q:v","2",str(args.salida/(name+".jpg"))],
           input=b''.join(frames),check=True)
print("Portada y segundos", times)
