"""Activation extraction using TransformerLens."""

import numpy as np
import torch
from typing import List, Dict, Any, Optional
from dataclasses import dataclass


@dataclass
class ActivationFrame:
    """Single frame of activation data."""

    layer_idx: int
    token_idx: int
    token: str
    head_activations: List[float]  # Per attention head
    mlp_activation: float
    residual_norm: float


class ActivationExtractor:
    """Extracts and processes activations from transformer models."""

    def __init__(self):
        self.model = None
        self.cached_activations: List[ActivationFrame] = []

    def load_model(self, model_name: str):
        """Load a model using TransformerLens."""
        try:
            import transformer_lens as tl

            print(f"Loading model: {model_name}")

            model_map = {"qwen-0.6b": "Qwen/Qwen3-0.6B"}
            tl_model_name = model_map.get(model_name, model_name)
            self.model = tl.HookedTransformer.from_pretrained(
                tl_model_name,
                device="cpu",  # Start with CPU for V1
                torch_dtype=torch.float32,
            )
            print(f"Model loaded successfully: {tl_model_name}")
            return True

        except Exception as e:
            print(f"Error loading model with TransformerLens: {e}")
            print("Falling back to mock activations")
            return False

    def extract_activations(
        self, prompt: str, num_layers: int, num_heads: int
    ) -> List[ActivationFrame]:
        """Extract activations for a given prompt."""

        if self.model is not None:
            return self._extract_real_activations(prompt)
        else:
            return self._generate_mock_activations(prompt, num_layers, num_heads)

    def _extract_real_activations(self, prompt: str) -> List[ActivationFrame]:
        """Extract real activations using TransformerLens."""
        import transformer_lens.utils as tl_utils

        frames = []

        # Tokenize
        tokens = self.model.to_tokens(prompt)
        token_strs = self.model.to_str_tokens(prompt)

        # Run with cache to get activations
        _, cache = self.model.run_with_cache(tokens)

        num_layers = self.model.cfg.n_layers
        num_heads = self.model.cfg.n_heads
        seq_len = tokens.shape[1]

        # Extract activations per layer and token
        for layer_idx in range(num_layers):
            # Get attention pattern for this layer
            attn_pattern = cache[
                f"blocks.{layer_idx}.attn.hook_pattern"
            ]  # [batch, head, seq, seq]

            # Get MLP activations
            mlp_out = cache[f"blocks.{layer_idx}.hook_mlp_out"]  # [batch, seq, d_model]

            # Get residual stream
            resid = cache[
                f"blocks.{layer_idx}.hook_resid_post"
            ]  # [batch, seq, d_model]

            for token_idx in range(seq_len):
                # Compute head activations - use attention output strength
                head_acts = []
                for head_idx in range(num_heads):
                    # Mean attention this head pays to all previous tokens
                    attn_score = (
                        attn_pattern[0, head_idx, token_idx, : token_idx + 1]
                        .mean()
                        .item()
                    )
                    head_acts.append(float(attn_score))

                # MLP activation - use norm of output
                mlp_act = torch.norm(mlp_out[0, token_idx]).item()

                # Residual norm
                resid_norm = torch.norm(resid[0, token_idx]).item()

                # Normalize to [0, 1] range
                head_acts_normalized = self._normalize(head_acts)

                frame = ActivationFrame(
                    layer_idx=layer_idx,
                    token_idx=token_idx,
                    token=token_strs[token_idx],
                    head_activations=head_acts_normalized,
                    mlp_activation=mlp_act,
                    residual_norm=resid_norm,
                )
                frames.append(frame)

        self.cached_activations = frames
        return frames

    def _generate_mock_activations(
        self, prompt: str, num_layers: int, num_heads: int
    ) -> List[ActivationFrame]:
        """Generate synthetic activations for testing."""
        print(f"Generating mock activations for: '{prompt}'")

        # Simple tokenization
        tokens = prompt.split()
        frames = []

        np.random.seed(42)  # Reproducible mock data

        for layer_idx in range(num_layers):
            for token_idx, token in enumerate(tokens):
                # Generate realistic-looking activation patterns
                # Earlier layers: more uniform, later layers: more focused
                layer_factor = (layer_idx + 1) / num_layers

                # Some heads activate more than others
                head_acts = []
                for head_idx in range(num_heads):
                    base_activation = np.random.beta(
                        2, 5
                    )  # Skewed towards lower values
                    token_bias = (
                        token_idx / len(tokens)
                    ) * 0.3  # Later tokens slightly more
                    layer_bias = layer_factor * 0.4  # Later layers more active

                    activation = np.clip(
                        base_activation + token_bias + layer_bias, 0, 1
                    )
                    head_acts.append(float(activation))

                mlp_act = float(np.random.beta(3, 3) * layer_factor)
                resid_norm = float(50 + 30 * layer_factor + np.random.randn() * 10)

                frame = ActivationFrame(
                    layer_idx=layer_idx,
                    token_idx=token_idx,
                    token=token,
                    head_activations=head_acts,
                    mlp_activation=mlp_act,
                    residual_norm=resid_norm,
                )
                frames.append(frame)

        self.cached_activations = frames
        return frames

    def _normalize(self, values: List[float]) -> List[float]:
        """Normalize values to [0, 1] range."""
        if not values:
            return []

        min_val = min(values)
        max_val = max(values)

        if max_val - min_val < 1e-6:
            return [0.5] * len(values)

        return [(v - min_val) / (max_val - min_val) for v in values]
