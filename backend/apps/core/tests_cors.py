from django.test import SimpleTestCase, override_settings


@override_settings(CORS_ALLOWED_ORIGINS=["http://localhost:3000"])
class CheckoutCorsTests(SimpleTestCase):
    def preflight(self, origin):
        return self.client.options(
            "/api/v1/pedidos/",
            HTTP_ORIGIN=origin,
            HTTP_ACCESS_CONTROL_REQUEST_METHOD="POST",
            HTTP_ACCESS_CONTROL_REQUEST_HEADERS="content-type,idempotency-key,x-csrftoken",
        )

    def test_checkout_permite_cabecalho_de_idempotencia(self):
        response = self.preflight("http://localhost:3000")
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response["Access-Control-Allow-Origin"], "http://localhost:3000")
        self.assertEqual(response["Access-Control-Allow-Credentials"], "true")
        headers = {item.strip().lower() for item in response["Access-Control-Allow-Headers"].split(",")}
        self.assertTrue({"content-type", "idempotency-key", "x-csrftoken"}.issubset(headers))
        self.assertIn("POST", response["Access-Control-Allow-Methods"])

    def test_checkout_nao_libera_origem_desconhecida(self):
        response = self.preflight("https://origem-nao-autorizada.example")
        self.assertNotIn("Access-Control-Allow-Origin", response)
