import logging
from typing import List, Dict

logger = logging.getLogger(__name__)

class DockerClient:
    """No-op Docker client — demo mode"""

    @classmethod
    def is_available(cls) -> bool:
        return False

    @classmethod
    def get_containers(cls, all: bool = True) -> List[Dict]:
        return []

def docker_client():
    return None
