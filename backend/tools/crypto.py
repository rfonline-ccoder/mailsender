import os
from cryptography.fernet import Fernet


def _get_key() -> bytes:
    key = os.getenv("FERNET_KEY")
    if not key:
        raise RuntimeError("FERNET_KEY is not set in environment")
    return key.encode("utf-8")


def get_fernet() -> Fernet:
    return Fernet(_get_key())


def encrypt_text(plain: str) -> str:
    f = get_fernet()
    return f.encrypt(plain.encode("utf-8")).decode("utf-8")


def decrypt_text(token: str) -> str:
    f = get_fernet()
    return f.decrypt(token.encode("utf-8")).decode("utf-8")


