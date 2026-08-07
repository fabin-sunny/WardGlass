from pydantic_settings import BaseSettings, SettingsConfigDict

class Settings(BaseSettings):
    app_name: str = "Wardglass API"
    database_url: str = "postgresql+asyncpg://postgres:postgres@localhost:5432/wardglass"
    redis_url: str = "redis://localhost:6379/0"
    groq_api_key: str = ""
    github_models_api_key: str = ""
    
    model_config = SettingsConfigDict(env_file=".env", env_file_encoding="utf-8")

settings = Settings()
