"""Model configuration management and TransformerLens integration."""
import json
from pathlib import Path
from typing import Optional, Dict, Any
from dataclasses import dataclass


@dataclass
class ModelConfig:
    """Parsed model configuration."""
    model_id: str
    num_layers: int
    num_heads: int
    hidden_size: int
    intermediate_size: int
    vocab_size: int
    model_type: str
    raw_config: Dict[str, Any]


class ModelManager:
    """Manages model configurations and loading."""
    
    def __init__(self, config_dir: str = "data/configs"):
        self.config_dir = Path(config_dir)
        self.configs: Dict[str, ModelConfig] = {}
        self._load_configs()
    
    def _load_configs(self):
        """Load all model configs from the config directory."""
        if not self.config_dir.exists():
            print(f"Config directory {self.config_dir} not found")
            return
        
        for config_file in self.config_dir.glob("*.json"):
            try:
                model_id = config_file.stem
                config = self._parse_config(config_file)
                self.configs[model_id] = config
                print(f"Loaded config: {model_id}")
            except Exception as e:
                print(f"Error loading {config_file}: {e}")
    
    def _parse_config(self, config_path: Path) -> ModelConfig:
        """Parse a model config file."""
        with open(config_path, 'r') as f:
            raw_config = json.load(f)
        
        return ModelConfig(
            model_id=config_path.stem,
            num_layers=raw_config.get("num_hidden_layers", 0),
            num_heads=raw_config.get("num_attention_heads", 0),
            hidden_size=raw_config.get("hidden_size", 0),
            intermediate_size=raw_config.get("intermediate_size", 0),
            vocab_size=raw_config.get("vocab_size", 0),
            model_type=raw_config.get("model_type", "unknown"),
            raw_config=raw_config
        )
    
    def get_config(self, model_id: str) -> Optional[ModelConfig]:
        """Get a specific model config."""
        return self.configs.get(model_id)
    
    def list_models(self) -> list[Dict[str, Any]]:
        """List all available models."""
        return [
            {
                "id": model_id,
                "type": config.model_type,
                "layers": config.num_layers,
                "heads": config.num_heads,
                "hidden_size": config.hidden_size
            }
            for model_id, config in self.configs.items()
        ]

