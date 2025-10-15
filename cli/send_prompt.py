#!/usr/bin/env python3
"""CLI tool to trigger inference via the API."""
import argparse
import requests
import time
import sys


def main():
    parser = argparse.ArgumentParser(
        description='Trigger brain visualization inference'
    )
    parser.add_argument(
        '--model',
        type=str,
        default='qwen-0.6b',
        help='Model ID (default: qwen-0.6b)'
    )
    parser.add_argument(
        '--prompt',
        type=str,
        required=True,
        help='Prompt text'
    )
    parser.add_argument(
        '--real-model',
        action='store_true',
        help='Use real TransformerLens model (slower)'
    )
    parser.add_argument(
        '--host',
        type=str,
        default='localhost',
        help='API host (default: localhost)'
    )
    parser.add_argument(
        '--port',
        type=int,
        default=8000,
        help='API port (default: 8000)'
    )
    
    args = parser.parse_args()
    
    base_url = f"http://{args.host}:{args.port}"
    
    # Create session
    print(f"Creating session for model '{args.model}'...")
    print(f"Prompt: {args.prompt}")
    
    try:
        response = requests.post(
            f"{base_url}/api/sessions/create",
            json={
                "model_id": args.model,
                "prompt": args.prompt,
                "use_real_model": args.real_model
            },
            timeout=10
        )
        response.raise_for_status()
        
        data = response.json()
        session_id = data['session_id']
        
        print(f"Session created: {session_id}")
        print(f"Status: {data['status']}")
        
        # Poll session status
        print("\nWaiting for inference to complete...")
        
        max_attempts = 60  # 60 seconds max
        for attempt in range(max_attempts):
            time.sleep(1)
            
            status_response = requests.get(
                f"{base_url}/api/sessions/{session_id}",
                timeout=5
            )
            status_response.raise_for_status()
            
            status_data = status_response.json()
            current_status = status_data['status']
            
            if current_status == 'completed':
                print(f"\n✓ Inference complete!")
                print(f"  Frames: {status_data['num_frames']}")
                print(f"\nView in browser: {base_url}/ui")
                sys.exit(0)
            elif current_status == 'failed':
                print(f"\n✗ Inference failed: {status_data.get('error', 'Unknown error')}")
                sys.exit(1)
            else:
                print('.', end='', flush=True)
        
        print("\n⚠ Timeout waiting for inference")
        sys.exit(1)
        
    except requests.exceptions.RequestException as e:
        print(f"\n✗ Error: {e}")
        print(f"\nMake sure the server is running at {base_url}")
        sys.exit(1)


if __name__ == '__main__':
    main()

