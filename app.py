import os
import time
import requests
import xml.etree.ElementTree as ET
from flask import Flask, jsonify, render_template, request
from bs4 import BeautifulSoup

app = Flask(__name__)

# In-memory cache for parsed release notes
feed_cache = {
    "data": None,
    "last_fetched": 0
}
CACHE_TTL = 300  # 5 minutes cache TTL

FEED_URL = "https://docs.cloud.google.com/feeds/bigquery-release-notes.xml"
ATOM_NS = {"atom": "http://www.w3.org/2005/Atom"}

def clean_text(html_content):
    """Extracts clean plaintext from HTML content for use in draft tweets."""
    if not html_content:
        return ""
    soup = BeautifulSoup(html_content, "html.parser")
    # Replace links with text (e.g. "Trigger-based scheduling")
    text = soup.get_text(separator=" ")
    # Replace multiple spaces/newlines with a single space
    return " ".join(text.split())

def fetch_and_parse_feed():
    """Fetches the Google Cloud BigQuery release notes feed and parses it."""
    response = requests.get(FEED_URL, timeout=10)
    response.raise_for_status()

    # Parse XML
    root = ET.fromstring(response.content)
    
    parsed_updates = []
    
    # Process each <entry>
    for entry in root.findall("atom:entry", ATOM_NS):
        title_elem = entry.find("atom:title", ATOM_NS)
        date_str = title_elem.text.strip() if title_elem is not None else "Unknown Date"
        
        updated_elem = entry.find("atom:updated", ATOM_NS)
        updated_str = updated_elem.text.strip() if updated_elem is not None else ""
        
        link_elem = entry.find("atom:link[@rel='alternate']", ATOM_NS)
        if link_elem is None:
            link_elem = entry.find("atom:link", ATOM_NS)
        link_url = link_elem.attrib.get("href", "") if link_elem is not None else ""
        
        content_elem = entry.find("atom:content", ATOM_NS)
        if content_elem is None or not content_elem.text:
            continue
            
        content_html = content_elem.text.strip()
        
        # Parse the HTML content to extract sub-updates grouped under <h3>
        soup = BeautifulSoup(content_html, "html.parser")
        
        # We look for h3 tags which mark the start of an update block (e.g., Feature, Changed, Deprecated, Fixed)
        # Note: If no h3 tag is found, treat the entire entry as a single update
        h3s = soup.find_all("h3")
        
        if not h3s:
            raw_text = clean_text(content_html)
            parsed_updates.append({
                "id": f"{date_str.replace(' ', '_')}_0",
                "date": date_str,
                "updated": updated_str,
                "link": link_url,
                "type": "Update",
                "content": content_html,
                "raw_text": raw_text
            })
            continue
            
        # If h3s are found, we split by h3 elements
        for idx, h3 in enumerate(h3s):
            update_type = h3.get_text().strip()
            
            # Gather all sibling elements until the next h3
            sibling_content = []
            sibling = h3.next_sibling
            while sibling and sibling.name != "h3":
                sibling_content.append(str(sibling))
                sibling = sibling.next_sibling
                
            sub_html = "".join(sibling_content).strip()
            raw_text = clean_text(sub_html)
            
            # Format unique ID for the sub-update
            sub_id = f"{date_str.replace(' ', '_')}_{idx}"
            
            # Anchor links usually point to the date, but let's make sure we have a clean reference
            anchor_link = link_url
            if "#" not in anchor_link:
                # E.g., https://docs.cloud.google.com/bigquery/docs/release-notes#June_23_2026
                anchor_link = f"{link_url}#{date_str.replace(' ', '_')}"
                
            parsed_updates.append({
                "id": sub_id,
                "date": date_str,
                "updated": updated_str,
                "link": anchor_link,
                "type": update_type,
                "content": sub_html,
                "raw_text": raw_text
            })
            
    return parsed_updates

@app.route("/")
def index():
    return render_template("index.html")

@app.route("/api/release-notes")
def get_release_notes():
    force_refresh = request.args.get("refresh", "false").lower() == "true"
    current_time = time.time()
    
    if force_refresh or not feed_cache["data"] or (current_time - feed_cache["last_fetched"] > CACHE_TTL):
        try:
            data = fetch_and_parse_feed()
            feed_cache["data"] = data
            feed_cache["last_fetched"] = current_time
            return jsonify({
                "success": True,
                "source": "network",
                "last_fetched": time.strftime("%Y-%m-%d %H:%M:%S", time.localtime(current_time)),
                "notes": data
            })
        except Exception as e:
            # If fetch fails but we have cached data, return the cache as fallback with warning
            if feed_cache["data"]:
                return jsonify({
                    "success": True,
                    "source": "cache_fallback",
                    "error": str(e),
                    "last_fetched": time.strftime("%Y-%m-%d %H:%M:%S", time.localtime(feed_cache["last_fetched"])),
                    "notes": feed_cache["data"]
                })
            return jsonify({
                "success": False,
                "error": f"Failed to fetch feed: {str(e)}"
            }), 500
    
    return jsonify({
        "success": True,
        "source": "cache",
        "last_fetched": time.strftime("%Y-%m-%d %H:%M:%S", time.localtime(feed_cache["last_fetched"])),
        "notes": feed_cache["data"]
    })

if __name__ == "__main__":
    app.run(debug=True, host="0.0.0.0", port=5000)
