from django.test.runner import DiscoverRunner


class ProjectTestRunner(DiscoverRunner):
    def run_tests(self, test_labels=None, **kwargs):
        return super().run_tests(test_labels or ['apps'], **kwargs)
