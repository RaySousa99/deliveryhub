from datetime import datetime
from zoneinfo import ZoneInfo
from unittest.mock import patch
from django.test import TestCase
from rest_framework.test import APIClient
from apps.accounts.models import User
from .models import ConfiguracaoLoja, HorarioFuncionamento


class HorariosTests(TestCase):
    @classmethod
    def setUpTestData(cls):
        cls.admin = User.objects.create_user(username='horarios',password='Audit!Password2026',is_staff=True,is_superuser=True)
        ConfiguracaoLoja.objects.create(nome_empresa='Loja',status_manual=None)

    def setUp(self):
        self.client = APIClient(); self.client.force_authenticate(self.admin)
        self.semana = [{'dia_semana':i,'fechado':True,'janelas':[]} for i in range(7)]

    def janela(self, dia, abre, fecha):
        self.semana[dia]['fechado'] = False
        self.semana[dia]['janelas'].append({'abre_em':abre,'fecha_em':fecha,'ordem':len(self.semana[dia]['janelas'])})

    def salvar(self):
        return self.client.put('/api/v1/admin/store/horarios/', self.semana, format='json')

    def estado(self, hora, dia=19):
        agora = datetime(2026,10,dia,hora[0],hora[1],tzinfo=ZoneInfo('America/Sao_Paulo'))
        with patch('apps.store.services.timezone.now',return_value=agora):
            return self.client.get('/api/v1/configuracao/').data['funcionamento']

    def test_get_cria_sete_dias_sem_horarios(self):
        r=self.client.get('/api/v1/admin/store/horarios/')
        self.assertEqual(r.status_code,200)
        self.assertEqual([d['dia_semana'] for d in r.data],list(range(7)))
        self.assertTrue(all(d['fechado'] and not d['janelas'] for d in r.data))

    def test_pausa_e_fechamento_exato(self):
        self.janela(0,'08:00','12:00');self.janela(0,'14:00','18:00')
        self.assertEqual(self.salvar().status_code,200)
        self.assertTrue(self.estado((10,0))['aberta'])
        self.assertEqual(self.estado((10,0))['fecha_as'],'12:00')
        estado=self.estado((12,0));self.assertFalse(estado['aberta'])
        self.assertEqual(estado['proxima_abertura'],{'hoje':True,'diaLabel':'Segunda','hora':'14:00'})
        self.assertFalse(self.estado((13,0))['aberta'])
        self.assertTrue(self.estado((14,0))['aberta'])
        self.assertFalse(self.estado((18,0))['aberta'])

    def test_madrugada_e_dia_desmarcado(self):
        self.janela(0,'22:00','02:00');self.assertEqual(self.salvar().status_code,200)
        self.assertTrue(self.estado((1,0),20)['aberta'])
        self.assertEqual(self.estado((1,0),20)['fecha_as'],'02:00')
        self.assertFalse(self.estado((2,0),20)['aberta'])

    def test_modo_manual_preservado_e_retorno_automatico(self):
        self.janela(0,'08:00','18:00');self.salvar()
        self.client.patch('/api/v1/admin/store/status/',{'status_manual':False},format='json')
        self.assertFalse(self.estado((10,0))['aberta'])
        self.assertEqual(self.estado((10,0))['modo'],'manual')
        self.client.patch('/api/v1/admin/store/status/',{'status_manual':None},format='json')
        self.assertTrue(self.estado((10,0))['aberta'])

    def test_dia_aberto_precisa_janela(self):
        self.semana[0]['fechado']=False
        self.assertEqual(self.salvar().status_code,400)

    def test_dias_duplicados_ou_incompletos_rejeitados(self):
        self.semana[-1]['dia_semana']=0
        self.assertEqual(self.salvar().status_code,400)
        self.semana=self.semana[:2]
        self.assertEqual(self.salvar().status_code,400)

    def test_intervalos_sobrepostos_rejeitados(self):
        self.janela(0,'08:00','12:00');self.janela(0,'11:00','14:00')
        self.assertEqual(self.salvar().status_code,400)

    def test_sobreposicao_entre_domingo_e_segunda_rejeitada(self):
        self.janela(6,'22:00','02:00');self.janela(0,'01:00','03:00')
        self.assertEqual(self.salvar().status_code,400)

    def test_horarios_iguais_rejeitados_sem_alterar_semana(self):
        self.janela(0,'08:00','18:00');self.salvar()
        self.semana[0]['janelas'][0]['fecha_em']='08:00'
        self.assertEqual(self.salvar().status_code,400)
        self.assertEqual(HorarioFuncionamento.objects.get(dia_semana=0).janelas.get().fecha_em.hour,18)

    def test_todos_dias_desmarcados_loja_fechada(self):
        self.assertEqual(self.salvar().status_code,200)
        self.assertFalse(self.estado((10,0))['aberta'])
        self.assertIsNone(self.estado((10,0))['proxima_abertura'])
