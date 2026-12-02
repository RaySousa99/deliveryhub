from pathlib import Path
from django.conf import settings
from django.core.files.storage import FileSystemStorage
from django.core.exceptions import ImproperlyConfigured


class DocumentStorage(FileSystemStorage):
    def __init__(self):
        super().__init__(file_permissions_mode=0o600, directory_permissions_mode=0o700)

    @property
    def base_location(self):
        pasta = Path(settings.PRIVATE_ROOT).resolve()
        media = Path(settings.MEDIA_ROOT).resolve()
        if pasta == media or media in pasta.parents:
            raise ImproperlyConfigured('PRIVATE_ROOT deve ficar fora da mídia pública.')
        return str(pasta)

    @property
    def location(self):
        return self.base_location

    def url(self, name):
        raise ValueError('Documento privado.')


def document_storage():
    return DocumentStorage()
