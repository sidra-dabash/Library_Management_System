
from pydantic import Field, SecretStr
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):

    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8-sig"
    )

    database_url: str = Field(
        default="sqlite:///./library.db",
        pattern=r"^sqlite:///"
    )

    secret_key: SecretStr = Field(min_length=32)

    access_token_expire_minutes: int = Field(
        default=30,
        gt=0
    )

    cors_origins: list[str] = Field(default_factory=list)


settings = Settings()
