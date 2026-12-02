CAPACIDADES = {
    'dashboard': 'accounts.access_dashboard', 'pedidos': 'orders.view_pedido',
    'produtos': 'catalog.view_produto', 'clientes': 'customers.view_cliente',
    'cupons': 'promotions.view_cupom', 'banners': 'store.view_banner',
    'financeiro': 'financeiro.view_despesa', 'relatorios': 'accounts.access_reports',
    'configuracoes': 'store.view_configuracaoloja', 'backup': 'backups.view_backup',
    'sistema': 'accounts.access_system', 'seguranca': 'accounts.manage_security',
    'importacao': 'accounts.import_data', 'exportacao': 'accounts.export_data',
    'horarios': 'store.view_horariofuncionamento', 'entrega':'delivery.view_configuracaoentrega',
    'pedidos_avancar':'orders.advance_pedido', 'pedidos_cancelar':'orders.cancel_pedido',
    'pagamentos':'payments.view_formapagamento', 'nichos':'catalog.view_nicho',
}


def permissoes_usuario(usuario):
    if usuario.is_superuser:
        return {'*'}
    funcionario = getattr(usuario, 'funcionario', None)
    permissoes = set(usuario.get_all_permissions())
    if funcionario and funcionario.cargo_id:
        permissoes.update(f'{app}.{nome}' for app, nome in funcionario.cargo.permissoes.values_list('content_type__app_label', 'codename'))
    return permissoes


def acessos_usuario(usuario):
    permissoes = permissoes_usuario(usuario)
    return [chave for chave, valor in CAPACIDADES.items() if '*' in permissoes or valor in permissoes] + (['email'] if usuario.is_superuser else [])


def permissao_rota(request, view):
    path = request.path
    if '/accounts/admin/' in path:
        if '/auth/me/' in path or '/auth/alterar-senha/' in path or '/configuracoes/dois-fatores/' in path:
            return None  # Operações da própria conta, sempre com revalidação de senha.
        return 'accounts.manage_security'
    trecho = path.split('/api/v1/admin/', 1)[-1].strip('/').split('/')
    area = trecho[0]
    recurso = trecho[1] if len(trecho) > 1 else ''
    if area == 'dashboard': return 'accounts.access_system' if recurso == 'sistema' else 'accounts.access_dashboard'
    if area == 'relatorios': return 'accounts.access_reports'
    if area == 'importacao-exportacao': return 'accounts.export_data' if recurso == 'exportar' else 'accounts.import_data'
    if area == 'notificacoes': return 'orders.view_pedido'
    mapa = {
        'catalog': {'produtos':'produto','categorias':'categoria','nichos':'nicho','ingredientes':'ingrediente','imagens-produto':'imagemproduto'},
        'customers': {'clientes':'cliente','etiquetas':'etiquetacliente'},
        'promotions': {'cupons':'cupom','promocoes':'promocao'},
        'store': {'config':'configuracaoloja','horarios':'horariofuncionamento','banners':'banner','status':'configuracaoloja'},
        'delivery': {'configuracao':'configuracaoentrega','cidades':'cidadeentrega','municipios':'cidadeentrega','bloqueios':'bloqueioentrega','areas-entrega':'areaentrega'},
        'payments': {'formas-pagamento':'formapagamento'},
        'backups': {'backups':'backup','configuracao':'configuracaobackup','restaurar':'backup'},
        'financeiro': {'despesas':'despesa','movimentos-caixa':'movimentocaixa','fechamentos-caixa':'fechamentocaixa'},
    }
    if area == 'store' and recurso == 'sistema': return 'accounts.access_system'
    if area == 'pedidos':
        if getattr(view,'action',None) == 'avancar_status': return 'orders.advance_pedido'
        if getattr(view,'action',None) == 'cancelar': return 'orders.cancel_pedido'
        app, modelo = 'orders', 'pedido'
    elif area in mapa:
        app = area
        modelo = mapa[area].get(recurso)
        if area == 'financeiro' and not modelo: modelo = 'movimentocaixa'
        if not modelo: return '!negado'
    else: return '!negado'
    metodo = request.method
    verbo = 'view' if metodo in ('GET','HEAD','OPTIONS') else 'delete' if metodo == 'DELETE' else 'add' if metodo == 'POST' and getattr(view,'action',None) == 'create' else 'change'
    if area == 'backups' and recurso == 'restaurar': return 'backups.restore_backup'
    if area == 'customers' and getattr(view,'action',None) == 'criar_pedido': return 'orders.add_pedido'
    return f'{app}.{verbo}_{modelo}'
