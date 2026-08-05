import os
from pathlib import Path
from typing import List, Set

class StackDetector:
    def __init__(self, repo_path: str):
        self.repo_path = Path(repo_path)

    def detect_stack(self) -> List[str]:
        """
        Detects languages and frameworks present in the repository.
        Returns a list of identified stack components.
        """
        stack: Set[str] = set()
        
        # Check root files for specific project indicators
        if (self.repo_path / "package.json").exists():
            stack.add("javascript")
            stack.add("nodejs")
            
        if (self.repo_path / "requirements.txt").exists() or (self.repo_path / "pyproject.toml").exists():
            stack.add("python")
            
        if (self.repo_path / "go.mod").exists():
            stack.add("golang")
            
        if (self.repo_path / "Cargo.toml").exists():
            stack.add("rust")
            
        if (self.repo_path / "pom.xml").exists() or (self.repo_path / "build.gradle").exists():
            stack.add("java")

        # Walk through the directory to find file extensions if no major package manager is found
        # or to just append raw languages
        for root, dirs, files in os.walk(self.repo_path):
            # Skip hidden directories like .git
            dirs[:] = [d for d in dirs if not d.startswith('.')]
            
            for file in files:
                ext = Path(file).suffix.lower()
                if ext in ['.js', '.jsx', '.ts', '.tsx']:
                    stack.add("javascript")
                    if ext in ['.ts', '.tsx']:
                        stack.add("typescript")
                elif ext == '.py':
                    stack.add("python")
                elif ext == '.go':
                    stack.add("golang")
                elif ext == '.rs':
                    stack.add("rust")
                elif ext in ['.java']:
                    stack.add("java")
                elif ext in ['.c', '.cpp', '.h', '.hpp']:
                    stack.add("c/c++")

        return list(stack)
