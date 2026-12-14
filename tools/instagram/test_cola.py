import copy
import json
import unittest
from cola import ROOT, date, next_post, fingerprint

class Cola(unittest.TestCase):
    def setUp(self):
        self.q=json.loads((ROOT/'cola.json').read_text())
        self.q['activo']=True
        self.q['publicaciones']=copy.deepcopy(self.q['publicaciones'][:3])
        self.a,self.b,self.c=self.q['publicaciones']
        self.a['estado']='publicada'
        self.b.update(estado='aprobada',pendientes=[],fecha='2026-12-16T19:00+01:00',requiere_producido=[])
        self.c.update(estado='revision',fecha=None)
        self.b['revision_sha256']=self.b['publica_sha256']=fingerprint(self.b)
    def action(self,minute='00'):
        return next_post(self.q,date('2026-12-16T19:'+minute+'+01:00'))['accion']
    def test_turno(self):
        self.assertEqual(self.action(),'verificar_en_instagram')
        self.assertEqual(self.action('01'),'esperar')
        self.q['activo']=False
        self.assertEqual(self.action(),'esperar')
    def test_no_repetir(self):
        for state in ['en_envio','programada']:
            self.b['estado']=state
            self.assertEqual(self.action(),'esperar')
        self.b.update(estado='publicada',instagram_id='prueba')
        self.assertEqual(next_post(self.q,date(self.b['fecha']))['id'],self.c['id'])
    def test_cambio(self):
        self.b['texto']=self.c['texto']
        with self.assertRaises(ValueError):self.action()
    def test_sin_permiso(self):
        self.b['publica_sha256']=None
        with self.assertRaises(ValueError):self.action()
    def test_orden(self):
        self.c['medios'].reverse()
        with self.assertRaises(ValueError):self.action()
    def test_dependencia(self):
        self.b['requiere_producido']=[self.c['id']]
        self.assertEqual(self.action(),'esperar')
    def test_duplicado(self):
        self.b["instagram_id"]="prueba"
        self.assertEqual(self.action(),"esperar")
    def test_fecha_invalida(self):
        self.b["fecha"]="2026-12-16T19:00+02:00"
        with self.assertRaises(ValueError):self.action()
    def test_plan(self):
        data=json.loads((ROOT/'cola.json').read_text())
        plan=(ROOT/'plan.md').read_text()
        for p in data['publicaciones']:
            self.assertIn('| {orden:02} | {turno} | {titulo} | {formato} | {revisa} |'.format(**p),plan)
    def test_identidad(self):
        self.c['id']=self.b['id']
        with self.assertRaises(ValueError):self.action()

if __name__=='__main__':unittest.main()
