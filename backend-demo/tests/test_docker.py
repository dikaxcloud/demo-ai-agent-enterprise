import pytest
from app.services.docker_service import DockerService

def test_get_containers():
    containers = DockerService.get_containers()
    assert isinstance(containers, list)

def test_get_host_stats():
    stats = DockerService.get_host_stats()
    assert 'cpu_percent' in stats
    assert 'mem_percent' in stats
