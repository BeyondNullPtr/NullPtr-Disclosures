import os
import json
import re
from datetime import datetime

# Script to generate articles.json for the blog
# This mimics the behavior of the GitHub Action

ARTICLES_DIR = 'articles'
OUTPUT_FILE = 'articles.json'

def parse_frontmatter(content):
    match = re.match(r'^---\n(.*?)\n---', content, re.DOTALL)
    if not match:
        return None, content
    
    fm_raw = match.group(1)
    body = content[match.end():].strip()
    
    title_match = re.search(r'title:\s*["\']?(.*?)["\']?$', fm_raw, re.MULTILINE)
    date_match = re.search(r'date:\s*["\']?(.*?)["\']?$', fm_raw, re.MULTILINE)
    
    title = title_match.group(1).strip() if title_match else ''
    date = date_match.group(1).strip() if date_match else ''
    
    return {'title': title, 'date': date}, body

def generate_manifest():
    if not os.path.exists(ARTICLES_DIR):
        print(f"Error: Directory '{ARTICLES_DIR}' not found.")
        return

    articles = []
    
    for filename in os.listdir(ARTICLES_DIR):
        if not filename.endswith('.md'):
            continue
            
        filepath = os.path.join(ARTICLES_DIR, filename)
        with open(filepath, 'r', encoding='utf-8') as f:
            content = f.read()
            
        fm, body = parse_frontmatter(content)
        
        if fm:
            title = fm.get('title') or filename.replace('.md', '')
            date = fm.get('date') or '1970-01-01'
        else:
            title = filename.replace('.md', '')
            date = '1970-01-01'
            
        # Create an excerpt (first 150 chars)
        excerpt = body[:150].replace('\n', ' ').strip()
        if len(body) > 150:
            excerpt += '...'
            
        articles.append({
            'file': filename,
            'title': title,
            'date': date,
            'excerpt': excerpt
        })
        
    # Sort by date descending
    articles.sort(key=lambda x: x['date'], reverse=True)
    
    with open(OUTPUT_FILE, 'w', encoding='utf-8') as f:
        json.dump(articles, f, indent=2)
        
    print(f"Successfully generated {OUTPUT_FILE} with {len(articles)} articles.")

if __name__ == '__main__':
    generate_manifest()
