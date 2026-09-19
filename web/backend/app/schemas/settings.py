"""The shapes the settings endpoints return.

Note what is absent: nothing here carries a key's value. `config/secrets.json`
holds live credentials in plaintext, so the response model itself is the
guarantee that one cannot be returned by accident.
"""
from pydantic import BaseModel


class ApiKeyState(BaseModel):
    key: str
    what: str
    state: str


class ApiKeys(BaseModel):
    keys: list[ApiKeyState]


class KeySaved(BaseModel):
    key: str
    state: str


class HintsImported(BaseModel):
    imported: int
    total: int
