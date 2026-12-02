from django.http import JsonResponse
from django.middleware.csrf import CsrfViewMiddleware


class ApiCsrfMiddleware(CsrfViewMiddleware):
    """DRF exempts its views; cookie authentication still requires CSRF checks."""

    def process_view(self, request, callback, callback_args, callback_kwargs):
        if request.path.startswith('/api/'):
            def protected_view(request):
                pass
            return super().process_view(request, protected_view, callback_args, callback_kwargs)
        return None

    def _reject(self, request, reason):
        return JsonResponse({'detail': 'Verificação de segurança inválida. Atualize a página e tente novamente.'}, status=403)

    def process_response(self, request, response):
        response = super().process_response(request, response)
        if request.path.startswith('/api/'):
            response['Cache-Control'] = 'no-store'
        return response
    def process_request(self, request):
        limite = 251*1024*1024 if request.path.endswith('/backups/restaurar/') else 6*1024*1024
        try:
            tamanho = int(request.META.get('CONTENT_LENGTH') or 0)
        except ValueError:
            return JsonResponse({'detail': 'Tamanho de solicitação inválido.'}, status=400)
        if request.method not in ('GET','HEAD','OPTIONS') and tamanho > limite:
            return JsonResponse({'detail': 'Arquivo ou solicitação excede o tamanho permitido.'}, status=413)
        return super().process_request(request)

