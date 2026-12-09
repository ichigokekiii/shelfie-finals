"""Builds SLIDE-FLOW.pdf from SLIDE-FLOW.md, with screenshots and diagrams on each slide.
Needs pandoc and Google Chrome (set CHROME to use another binary). Run:
    python3 team-presentation/build-slideflow-pdf.py
"""
import os, re, subprocess, tempfile

here = os.path.dirname(os.path.abspath(__file__))
chrome = os.environ.get("CHROME", "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome")

# Screenshots to place at the end of each slide: (file, caption).
shots = {
    1: [("s01-landing.jpg", "Landing page, signed out (reference size)")],
    3: [("s09-profile-menu.jpg", "Profile menu after login")],
    9: [("s16-member-403-1280.png", "A member opening /admin gets the 403 page")],
    10: [("s10-register-1280.png", "Register"), ("s10-duplicate-email-1280.png", "Duplicate email error"),
         ("s10-wrong-password-1280.png", "Wrong password error"), ("s10-after-reload-1280.png", "Still signed in after reload")],
    11: [("s11-sell-step1-select.jpg", "Step 1: select items (sample data)"), ("s11-sell-step2-details.jpg", "Step 2: edit each item (sample data)")],
    12: [("s12-feed.jpg", "Feed (sample data)"), ("s12-listing-detail.jpg", "Listing page (sample data)"), ("s12-seller-profile.jpg", "Seller profile (sample data)")],
    13: [("s13-inbox.jpg", "Inbox (sample data)"), ("s13-thread.jpg", "Thread (sample data)"), ("s13-purchase-requests.jpg", "Purchase requests (sample data)")],
    14: [("s14-my-listings.jpg", "My profile, Listings tab (sample data)")],
    15: [("s15-admin-dashboard.jpg", "Admin dashboard"), ("s15-admin-categories.jpg", "Categories (ph7-admin)"),
         ("s15-admin-listings.jpg", "Listings with Hide and Delete (ph7-admin)"), ("s15-admin-users-blocked.jpg", "Users with Block (ph7-admin)"),
         ("s15-blocked-login-375.jpg", "Blocked member refused at login, 375 px")],
    16: [("s16-admin-login-1280.png", "Admin login"), ("s16-member-403-1280.png", "Member gets 403")],
    17: [("s17-admin-api-docs.jpg", "Blade API docs page")],
    18: [("s18-feed-375.jpg", "Phone, 375 px"), ("s18-components-768.jpg", "Tablet, 768 px"), ("s18-feed-1280.jpg", "Desktop, 1280 px")],
}

def flow(steps):
    cells = '<span class="arrow">&rarr;</span>'.join(f'<div class="step"><b>{i}</b>{t}</div>' for i, t in enumerate(steps, 1))
    return f'<div class="flow">{cells}</div>'

diagrams = {
    5: flow(["Seller uploads one photo", "Qwen suggests items with boxes", "Seller picks, edits, publishes",
             "Buyer saves and messages", "Purchase request, seller accepts", "Admin moderates"]),
    7: '<div class="flow">' + '<span class="arrow">&rarr;</span>'.join(
        f'<div class="step small">{t}</div>' for t in
        ["Browser: React :5173", "Vite proxy /api", "Laravel route", "Controller", "Form Request", "Gate", "Eloquent + DB", "API Resource (JSON)"]) + '</div>',
    8: '<div class="er">users &rarr; listings &rarr; listing_images<br>'
       'listings &larr; categories<br>'
       'listings &rarr; saves, conversations (&rarr; messages), purchase_requests<br>'
       'users &rarr; uploads &rarr; detection_candidates</div>',
}

md = open(os.path.join(here, "SLIDE-FLOW.md"), encoding="utf-8").read()
parts = re.split(r"(?m)^(?=## Slide \d+\.)", md)
out = [parts[0]]
for part in parts[1:]:
    n = int(re.match(r"## Slide (\d+)\.", part).group(1))
    # Keep the trailing "---" rule out of the slide body and re-add figures before it.
    body = re.sub(r"\n---\s*$", "", part.rstrip())
    extra = ""
    if n in diagrams:
        extra += "\n\n" + diagrams[n] + "\n"
    if n in shots:
        extra += '\n\n<div class="figs">' + "".join(
            f'<figure><img src="{os.path.join(here, "screenshots", f)}"><figcaption>{c}</figcaption></figure>' for f, c in shots[n]
        ) + "</div>\n"
    out.append(body + extra + "\n")
combined = "".join(out)

# Pandoc needs a blank line before a list or table that follows a text line.
fixed, prev = [], ""
for line in combined.split("\n"):
    kind = "li" if re.match(r"\s*([-*]|\d+\.) ", line) else "tb" if line.startswith("|") else ""
    prev_kind = "li" if re.match(r"\s*([-*]|\d+\.) ", prev) else "tb" if prev.startswith("|") else ""
    if kind and prev.strip() and kind != prev_kind and not prev.startswith("<"):
        fixed.append("")
    fixed.append(line)
    prev = line
combined = "\n".join(fixed)

with tempfile.TemporaryDirectory() as tmp:
    src = os.path.join(tmp, "slides.md")
    html = os.path.join(tmp, "slides.html")
    open(src, "w", encoding="utf-8").write(combined)
    subprocess.run(["pandoc", src, "--standalone", "-f", "markdown+raw_html", "--css", os.path.join(here, "slides.css"),
                    "--embed-resources", "--metadata", "pagetitle=Shelfie slide flow", "-o", html], check=True)
    text = open(html, encoding="utf-8").read()
    for tag, cls in [("[REAL, ph7-admin]", "t-ph7"), ("[REAL]", "t-real"), ("[SAMPLE DATA]", "t-sample"), ("[NOT BUILT]", "t-not")]:
        text = text.replace(f"<strong>{tag}</strong>", f'<strong class="tag {cls}">{tag.strip("[]")}</strong>')
    open(html, "w", encoding="utf-8").write(text)
    pdf = os.path.join(here, "SLIDE-FLOW.pdf")
    subprocess.run([chrome, "--headless=new", "--disable-gpu", "--no-pdf-header-footer", f"--print-to-pdf={pdf}", f"file://{html}"],
                   check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
print("Built SLIDE-FLOW.pdf")
