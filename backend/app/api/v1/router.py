from fastapi import APIRouter
from app.api.v1.endpoints import auth, businesses, transactions, products, customers, production, analytics, voice, advisor

api_router = APIRouter()

api_router.include_router(auth.router, prefix="/auth", tags=["auth"])
api_router.include_router(businesses.router, prefix="/businesses", tags=["businesses"])
api_router.include_router(
    transactions.router,
    prefix="/businesses/{business_id}/transactions",
    tags=["transactions"],
)
api_router.include_router(
    products.router,
    prefix="/businesses/{business_id}/products",
    tags=["products"],
)
api_router.include_router(
    customers.router,
    prefix="/businesses/{business_id}/customers",
    tags=["customers"],
)
api_router.include_router(
    production.router,
    prefix="/businesses/{business_id}/production",
    tags=["production"],
)
api_router.include_router(
    analytics.router,
    prefix="/businesses/{business_id}/analytics",
    tags=["analytics"],
)
api_router.include_router(
    voice.router,
    prefix="/businesses/{business_id}/voice",
    tags=["voice"],
)
api_router.include_router(
    advisor.router,
    prefix="/businesses/{business_id}/advisor",
    tags=["advisor"],
)
