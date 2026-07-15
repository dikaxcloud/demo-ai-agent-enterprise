import uvicorn
import os
import sys
import logging
from app.core.config import settings

logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

if __name__ == "__main__":
    port = 2011
    host = "0.0.0.0"

    logger.info(f"🚀 [DEMO] Starting backend on {host}:{port}")

    try:
        uvicorn.run(
            "app:app",
            host=host,
            port=port,
            reload=False,
            log_level="info",
            timeout_keep_alive=30,
            limit_concurrency=100,
            access_log=True
        )
    except OSError as e:
        if "Address already in use" in str(e):
            logger.error(f"❌ Port {port} already in use!")
            sys.exit(1)
        else:
            logger.error(f"❌ Error: {e}")
            raise
    except Exception as e:
        logger.error(f"❌ Unexpected error: {e}")
        raise
