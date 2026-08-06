import asyncio
import tempfile
import shutil
import os
from pathlib import Path

class RepositoryCloner:
    def __init__(self, base_temp_dir: str = "/tmp/wardglass_scans"):
        self.base_temp_dir = Path(base_temp_dir)
        self.base_temp_dir.mkdir(parents=True, exist_ok=True)

    async def clone_repo(self, repo_url: str, github_token: str = None) -> str:
        """
        Shallow clones a git repository into a temporary directory.
        Returns the path to the cloned repository.
        """
        # Create a unique temporary directory for this scan
        scan_dir = tempfile.mkdtemp(dir=self.base_temp_dir, prefix="scan_")
        
        try:
            # Inject token for private repos
            clone_url = repo_url
            if github_token and clone_url.startswith("https://github.com/"):
                clone_url = clone_url.replace("https://github.com/", f"https://x-access-token:{github_token}@github.com/")

            # Run git clone --depth 1
            process = await asyncio.create_subprocess_exec(
                "git", "clone", "--depth", "1", clone_url, scan_dir,
                stdout=asyncio.subprocess.PIPE,
                stderr=asyncio.subprocess.PIPE
            )
            stdout, stderr = await process.communicate()
            
            if process.returncode != 0:
                # Cleanup on failure
                self.cleanup(scan_dir)
                raise RuntimeError(f"Failed to clone repository: {stderr.decode()}")
                
            return scan_dir
        except Exception as e:
            self.cleanup(scan_dir)
            raise e

    def cleanup(self, path: str):
        """
        Removes the temporary directory.
        """
        if os.path.exists(path):
            shutil.rmtree(path, ignore_errors=True)
