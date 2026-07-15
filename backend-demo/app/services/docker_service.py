import logging
from typing import Dict, List, Optional
from app.services.demo_data import demo_data

logger = logging.getLogger(__name__)

class DockerService:
    @staticmethod
    def get_containers(all: bool = True) -> List[Dict]:
        return demo_data.get_containers(all)

    @staticmethod
    def get_container_stats(container_name: str) -> Optional[Dict]:
        return demo_data.get_container_stats(container_name)

    @staticmethod
    def get_container_logs(container_name: str, lines: int = 100) -> str:
        return demo_data.get_container_logs(container_name, lines)

    @staticmethod
    def get_container_detail(container_name: str) -> Optional[Dict]:
        return demo_data.get_container_detail(container_name)

    @staticmethod
    def start_container(container_name: str) -> Dict:
        return demo_data.simulate_container_action(container_name, "start")

    @staticmethod
    def stop_container(container_name: str) -> Dict:
        return demo_data.simulate_container_action(container_name, "stop")

    @staticmethod
    def restart_container(container_name: str) -> Dict:
        return demo_data.simulate_container_action(container_name, "restart")

    @staticmethod
    def get_host_stats() -> Dict:
        return demo_data.get_host_stats()
