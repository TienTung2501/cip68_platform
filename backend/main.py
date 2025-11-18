"""
FastAPI Backend Server for CIP-68 NFT Platform
Main application entry point
"""

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from contextlib import asynccontextmanager

from config import settings
from routes import mint, query, update, burn, wallet, transaction


@asynccontextmanager
async def lifespan(app: FastAPI):
    """Lifespan events for startup and shutdown"""
    # Startup
    print("🚀 Starting CIP-68 NFT Backend Server...")
    print(f"📡 Network: {settings.cardano_network}")
    print(f"🔗 Blockfrost Project ID: {settings.blockfrost_project_id[:8]}...")
    
    yield
    
    # Shutdown
    print("👋 Shutting down server...")


# Create FastAPI app
app = FastAPI(
    title="CIP-68 NFT Platform API",
    description="Backend API for CIP-68 NFT operations using PyCardano",
    version="1.0.0",
    lifespan=lifespan,
    docs_url="/docs",
    redoc_url="/redoc"
)

# Configure CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.allowed_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Include routers
app.include_router(mint.router)
app.include_router(query.router)
app.include_router(update.router)
app.include_router(burn.router)
app.include_router(wallet.router)
app.include_router(transaction.router)  # Unsigned tx building endpoints


@app.get("/")
async def root():
    """Root endpoint"""
    return {
        "message": "CIP-68 NFT Platform API",
        "version": "1.0.0",
        "docs": "/docs",
        "network": settings.cardano_network
    }


@app.get("/health")
async def health_check():
    """Health check endpoint"""
    return {
        "status": "healthy",
        "network": settings.cardano_network
    }


if __name__ == "__main__":
    import uvicorn
    
    uvicorn.run(
        "main:app",
        host=settings.host,
        port=settings.port,
        reload=settings.reload
    )
