from datetime import datetime, timedelta
from django.utils import timezone
from .models import ConfiguracaoLoja, HorarioFuncionamento


def estado_funcionamento(agora=None):
    config = ConfiguracaoLoja.carregar()
    agora = timezone.localtime(agora or timezone.now())
    dias = {h.dia_semana: h for h in HorarioFuncionamento.objects.prefetch_related('janelas').all()}
    intervalos = []
    for deslocamento in range(-1, 8):
        data = agora.date() + timedelta(days=deslocamento)
        dia = dias.get(data.weekday())
        if dia is None or dia.fechado:
            continue
        for janela in dia.janelas.all():
            inicio = timezone.make_aware(datetime.combine(data, janela.abre_em))
            fim = timezone.make_aware(datetime.combine(data, janela.fecha_em))
            if fim <= inicio:
                fim += timedelta(days=1)
            intervalos.append((inicio, fim))
    ativo = next(((inicio, fim) for inicio, fim in sorted(intervalos) if inicio <= agora < fim), None)
    aberta = config.status_manual if config.status_manual is not None else ativo is not None
    proxima = None
    if not aberta and config.status_manual is None:
        futuro = next(((inicio, fim) for inicio, fim in sorted(intervalos) if inicio > agora), None)
        if futuro:
            inicio = futuro[0]
            proxima = {'hoje': inicio.date() == agora.date(), 'diaLabel': ['Segunda','Terça','Quarta','Quinta','Sexta','Sábado','Domingo'][inicio.weekday()], 'hora': inicio.strftime('%H:%M')}
    return {'aberta': aberta, 'dia_semana': agora.weekday(), 'fecha_as': ativo[1].strftime('%H:%M') if ativo and config.status_manual is None else None, 'proxima_abertura': proxima, 'modo': 'automatico' if config.status_manual is None else 'manual'}


def loja_aberta(agora=None):
    return estado_funcionamento(agora)['aberta']
