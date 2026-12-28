"""Optional read-only MineScout export API."""
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from .config import VERSION, Settings, origins
from .routers.content import router


def create_app() -> FastAPI:
    app = FastAPI(title="MineScout synthetic export API", version=VERSION)
    app.add_middleware(CORSMiddleware, allow_origins=origins(Settings()), allow_methods=["GET"], allow_headers=["*"])
    app.include_router(router)

    @app.get("/health")
    def health() -> dict:
        return {"status": "ok"}

    return app


app = create_app()
