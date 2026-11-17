#!/usr/bin/env python3
"""
Random Skill Generator
----------------------
Picks a random, genuinely useful (often high-income) skill sized for a DAY, WEEK
or MONTH, and prints a step-by-step plan to learn it.

Usage:
    python skill_generator.py            # asks you day / week / month
    python skill_generator.py day        # skip the question
    python skill_generator.py week
    python skill_generator.py month
    python skill_generator.py history    # see what you've rolled + marked done
    python skill_generator.py done       # mark your last skill as completed

It remembers what you've already rolled (skill_history.json) so you don't get
repeats until you've been through the whole list for that timeframe.
"""

import json
import random
import sys
from datetime import date
from pathlib import Path

HISTORY_FILE = Path(__file__).with_name("skill_history.json")

# --------------------------------------------------------------------------
# SKILL BANK
# income: rough UK earning potential once you're decent (not day 1).
# --------------------------------------------------------------------------
SKILLS = {
    "day": [
        {
            "name": "Touch Typing (60+ WPM)",
            "why": "Every desk job, every essay, every line of code is faster. Saves you hundreds of hours over GCSEs/A-levels alone.",
            "income": "Indirect — multiplies the speed of every other skill.",
            "steps": [
                "Go to keybr.com or monkeytype.com and take a baseline test. Write the WPM down.",
                "Fix your hand position: fingers on ASDF / JKL; — thumbs on space. Don't look down.",
                "Do 3 x 15-minute sessions on keybr.com focusing on ACCURACY over speed (aim 97%+).",
                "Cover your hands with a tea towel if you keep looking.",
                "Retest at the end of the day. Then do 10 mins daily for 2 weeks to lock it in.",
            ],
            "proof": "Screenshot of a monkeytype result at 97%+ accuracy.",
        },
        {
            "name": "Excel / Google Sheets Essentials",
            "why": "The most-used business tool on the planet. Lets you track your workout-plan sales, trading journal, revision timetable.",
            "income": "Junior analyst / admin roles £25k–£35k; it's the base of finance careers.",
            "steps": [
                "Open Google Sheets. Build a table: Date, Client, Plan, Price, Paid (Y/N).",
                "Learn SUM, AVERAGE, COUNTIF, SUMIF on that table.",
                "Learn IF and VLOOKUP/XLOOKUP — e.g. look up a plan price from a second tab.",
                "Add conditional formatting (unpaid = red) and freeze the header row.",
                "Make one chart: revenue per month. Done — you now have a real business tracker.",
            ],
            "proof": "A working sales tracker for your workout plans.",
        },
        {
            "name": "Writing a Cold Email / DM That Gets Replies",
            "why": "Every job, client and deal starts with a message. Most people write terrible ones.",
            "income": "Directly drives sales — your workout plans, freelance work, internships.",
            "steps": [
                "Learn the structure: 1 line personalised hook → 1 line value → 1 clear ask. Under 80 words.",
                "Read 3 examples: search 'cold email examples Alex Berman' or 'Lemlist cold email templates'.",
                "Write 5 versions of a DM selling your workout plan to a specific person type (e.g. 16yo wanting to bench more).",
                "Cut every word that doesn't earn its place. Remove 'I hope you're well'.",
                "Send 5 real ones today. Track replies in a sheet.",
            ],
            "proof": "5 sent messages + reply rate logged.",
        },
        {
            "name": "Basic Personal Finance (Budget, ISA, Compound Interest)",
            "why": "You trade XAUUSD — you need to understand where money should sit when it's NOT in a trade.",
            "income": "Saves/grows money for life. Not knowing this costs people tens of thousands.",
            "steps": [
                "Learn the 50/30/20 budgeting rule and apply it to whatever money you earn now.",
                "Learn what a Lifetime ISA, Stocks & Shares ISA and Junior ISA are (MoneySavingExpert guides).",
                "Use a compound interest calculator: £100/month at 8% from age 16 vs age 26. Look at the gap.",
                "Learn what an index fund is (e.g. FTSE Global All Cap / S&P 500 tracker) and why fees matter.",
                "Write a one-page money plan for yourself: earn → save % → invest % → trade risk capital %.",
            ],
            "proof": "Your one-page money plan.",
        },
        {
            "name": "Using AI Tools Properly (Prompting)",
            "why": "People who use AI well will out-produce people who don't. Employers already want this.",
            "income": "Speeds up any job; 'AI automation' freelancers charge £30–£100/hr.",
            "steps": [
                "Learn the structure: Role + Context + Task + Format + Constraints.",
                "Take one revision topic (e.g. AQA Biology: cell transport) and make AI quiz you on it with exam-style questions.",
                "Ask it to mark your answer against the mark scheme style and tell you what you lost marks on.",
                "Use it to draft a sales page for your workout plan, then edit it yourself — never paste raw.",
                "Save your 5 best prompts in a note for reuse.",
            ],
            "proof": "A saved prompt library of 5 prompts you'll actually reuse.",
        },
        {
            "name": "Public Speaking Basics",
            "why": "Interviews, presentations, sales calls, coaching clients. Confident speakers get paid more.",
            "income": "Massive multiplier for sales, management and coaching income.",
            "steps": [
                "Pick a topic you know (bench press technique). Write 3 key points.",
                "Record a 2-minute talk on your phone. Don't script word for word — bullet points only.",
                "Watch it back. Count filler words ('um', 'like'). Note pace and eye contact.",
                "Re-record replacing fillers with a pause. Pauses sound confident.",
                "Repeat 3 times. Compare take 1 vs take 3.",
            ],
            "proof": "Take 1 vs take 3 recordings.",
        },
    ],
    "week": [
        {
            "name": "Canva Design for Social Media & Products",
            "why": "Your workout plans look more premium = you can charge more. Small businesses pay for this constantly.",
            "income": "Freelance social media design £15–£40/hr; boosts your own product prices.",
            "steps": [
                "Day 1: Learn design basics — contrast, alignment, max 2 fonts, whitespace. (Canva Design School, free.)",
                "Day 2: Recreate 3 Instagram posts from fitness brands you like (for practice, don't post copies).",
                "Day 3: Redesign your workout plan PDF: cover page, consistent headings, your branding colours.",
                "Day 4: Make a 5-slide Instagram carousel ('5 mistakes stopping your bench').",
                "Day 5: Make a simple logo + brand kit (colours, fonts).",
                "Day 6–7: Build a mini portfolio of 6 designs. Post 2 of them.",
            ],
            "proof": "Redesigned workout plan PDF + 6-piece portfolio.",
        },
        {
            "name": "Short-Form Video Editing (CapCut)",
            "why": "Attention = money. Every brand and creator needs editors. Grows your fitness business too.",
            "income": "Freelance editors £20–£50 per short; good ones £2k+/month.",
            "steps": [
                "Day 1: Learn CapCut basics — cuts, trims, splitting, aspect ratio 9:16.",
                "Day 2: Learn captions (auto-captions + styling) and why the first 2 seconds matter (hook).",
                "Day 3: Film your bench session. Edit a 20-second clip with hook, captions, music.",
                "Day 4: Learn zooms, B-roll, sound effects, jump cuts.",
                "Day 5: Study 5 viral fitness shorts frame by frame: what happens every 2 seconds?",
                "Day 6–7: Edit 3 full shorts and post them. Check retention stats.",
            ],
            "proof": "3 posted shorts with retention data.",
        },
        {
            "name": "Sales Fundamentals",
            "why": "The highest-paid people in almost any industry can sell. Directly increases your workout plan revenue.",
            "income": "SDR/sales roles £30k–£60k+ with commission; uncapped in many companies.",
            "steps": [
                "Day 1: Read summaries of 'SPIN Selling' and '$100M Offers' (Alex Hormozi) — focus on value equation.",
                "Day 2: Learn discovery questions: what's their goal, what's stopping them, what have they tried.",
                "Day 3: Rewrite your workout plan offer using the value equation (dream outcome, likelihood, time, effort).",
                "Day 4: Learn objection handling: price, 'I'll think about it', 'I can do it myself'. Script answers.",
                "Day 5: Role-play a sales call with a friend or with AI acting as a sceptical buyer.",
                "Day 6–7: Talk to 5 real potential clients. Log objections you hear.",
            ],
            "proof": "New offer + 5 real conversations logged with objections.",
        },
        {
            "name": "Build a Website With No Code (Carrd / Framer)",
            "why": "A real site makes your workout plans look legit and lets you take payments 24/7.",
            "income": "Freelance landing pages for small businesses £150–£800 each.",
            "steps": [
                "Day 1: Look at 10 high-converting landing pages (fitness coaches). Note the section order.",
                "Day 2: Write the copy first: headline, problem, solution, proof, offer, FAQ, CTA.",
                "Day 3: Build it in Carrd (cheap) or Framer (free tier).",
                "Day 4: Add payments via Stripe or a Gumroad/Payhip link.",
                "Day 5: Make it fast and mobile-friendly. Test on your phone.",
                "Day 6–7: Get 3 people to use it and tell you where they got confused. Fix it.",
            ],
            "proof": "A live page selling your plan.",
        },
        {
            "name": "Speed Reading & Note-Taking System",
            "why": "GCSE content is huge. A good system = better grades in less time. Lifetime skill.",
            "income": "Indirect — better grades, faster learning of every paid skill.",
            "steps": [
                "Day 1: Learn the Cornell note method and active recall (close the book, write what you remember).",
                "Day 2: Apply it to one History topic. Turn notes into 20 flashcard questions (Anki).",
                "Day 3: Learn spaced repetition — set Anki to review daily.",
                "Day 4: Practise skimming: headings → bold terms → summary → then details.",
                "Day 5: Do a past paper question using only your notes. Mark it.",
                "Day 6–7: Roll the system out to Psychology + Science.",
            ],
            "proof": "Anki deck with 100+ cards + one marked past paper.",
        },
        {
            "name": "Copywriting",
            "why": "Words sell. Sales pages, emails, ads — businesses pay serious money for words that convert.",
            "income": "Junior copywriters £25k–£35k; freelance email copy £100–£500 per email sequence.",
            "steps": [
                "Day 1: Learn AIDA and PAS (Problem–Agitate–Solve) frameworks.",
                "Day 2: Handwrite 2 famous sales letters (e.g. Gary Halbert's) — it trains your rhythm.",
                "Day 3: Write 10 headlines for your workout plan. Pick the best 2.",
                "Day 4: Write a full sales page for the plan using PAS.",
                "Day 5: Write a 3-email welcome sequence for new buyers.",
                "Day 6–7: Get feedback (r/copywriting or a mate who'd buy it). Rewrite.",
            ],
            "proof": "Sales page + 3-email sequence.",
        },
    ],
    "month": [
        {
            "name": "Python Programming",
            "why": "Automate anything, analyse your XAUUSD trades, build tools. Foundation for data, AI and software jobs.",
            "income": "Junior devs £30k–£45k; senior / quant / AI roles £70k–£150k+.",
            "steps": [
                "Week 1: Basics — variables, if/else, loops, functions, lists, dicts. (Free: 'Automate the Boring Stuff' or CS50P.)",
                "Week 2: Files, modules, error handling. Build: a revision quiz app from a CSV of questions.",
                "Week 3: Libraries — pandas + matplotlib. Export your MT5 trade history and analyse win rate, avg R, best session.",
                "Week 4: Build a real project: a bench press progress tracker that predicts when you'll hit 140kg from your logged lifts.",
                "Put both projects on GitHub with a README.",
                "Daily: 45 mins minimum. Type the code yourself — never just copy.",
            ],
            "proof": "2 projects on GitHub, one of them analysing your real trades.",
        },
        {
            "name": "Data Analysis (SQL + Excel + Dashboards)",
            "why": "Every company has data and not enough people who can read it. Clear path into finance/tech.",
            "income": "Data analysts £30k–£55k; with finance knowledge much higher.",
            "steps": [
                "Week 1: SQL basics — SELECT, WHERE, GROUP BY, ORDER BY, JOIN. (Free: SQLBolt, Mode SQL tutorial.)",
                "Week 2: Advanced Excel — pivot tables, XLOOKUP, charts, data cleaning.",
                "Week 3: Learn Looker Studio or Power BI. Build a dashboard of your trading journal.",
                "Week 4: Find a public dataset (Kaggle, ONS) and write up 3 insights with charts.",
                "Practise explaining one insight in 30 seconds — that's what employers actually want.",
            ],
            "proof": "A trading dashboard + one public-data case study.",
        },
        {
            "name": "Personal Training Fundamentals / Programming Science",
            "why": "You already sell workout plans. Real knowledge = better results for clients = referrals = higher prices.",
            "income": "Online coaches £50–£200 per client/month. Level 3 PT qualified coaches earn £25k–£60k+.",
            "steps": [
                "Week 1: Learn progressive overload, volume, intensity, RPE/RIR, frequency. (Stronger By Science free articles.)",
                "Week 2: Learn periodisation — linear, DUP, block. Apply it to your own 140kg bench plan.",
                "Week 3: Learn basic nutrition — TDEE, protein targets, calorie surplus/deficit. Build a template calculator.",
                "Week 4: Rebuild your sold workout plan with all of this. Add a check-in system.",
                "Look into Level 2/3 PT qualifications for after you turn 16+/18 (check provider age rules).",
            ],
            "proof": "Upgraded workout plan with periodisation + nutrition calculator.",
        },
        {
            "name": "Risk Management & Trading Journal Discipline",
            "why": "You trade XAUUSD. Most traders lose because of risk, not entries. This skill keeps your account alive.",
            "income": "Protects capital; foundation for any finance career (risk analyst £35k–£80k+).",
            "steps": [
                "Week 1: Learn position sizing: risk 0.5–1% per trade max. Build a lot-size calculator for XAUUSD in Sheets.",
                "Week 2: Learn R-multiples and expectancy = (win% x avg win) − (loss% x avg loss). Calculate yours.",
                "Week 3: Journal EVERY trade: setup, session, entry reason, screenshot, emotion, result in R.",
                "Week 4: Review: which setups actually make money? Cut the rest. Write a one-page trading plan.",
                "Rule: demo or tiny size until you have 50+ journaled trades with positive expectancy.",
            ],
            "proof": "50-trade journal + written trading plan with expectancy number.",
        },
        {
            "name": "Digital Marketing (Meta/TikTok Ads + Organic)",
            "why": "Know how to get customers and you can make money from any product, including your own.",
            "income": "Marketing exec £28k–£40k; freelance ad managers £500–£2k per client/month.",
            "steps": [
                "Week 1: Learn the funnel: awareness → interest → trust → purchase. Map yours for workout plans.",
                "Week 2: Organic content — post 1 short a day with a clear hook, track what works.",
                "Week 3: Learn ad basics (targeting, creatives, CTR, CPC, CPA, ROAS) via Meta Blueprint (free). Note: running ads needs 18+ or a parent's account.",
                "Week 4: Build a lead magnet (free 'bench +10kg' PDF) to collect emails, then sell the full plan.",
                "Track: views → clicks → sales. Calculate your conversion rate.",
            ],
            "proof": "Lead magnet + funnel numbers for the month.",
        },
        {
            "name": "Spanish / German / Mandarin to Conversational Basics",
            "why": "Languages open international jobs, and bilingual employees earn a premium. If you already speak a second language at home, leverage it.",
            "income": "Bilingual roles often pay 5–20% more; translation/interpreting work.",
            "steps": [
                "Week 1: Learn the 300 most common words (Anki deck) + basic pronunciation.",
                "Week 2: Learn present tense + 50 survival phrases. Speak out loud daily.",
                "Week 3: Do 15 mins/day of comprehensible input (YouTube: 'Dreaming Spanish' style channels).",
                "Week 4: Book one conversation with a tutor (iTalki) or language exchange (Tandem).",
                "Note: if you already speak a community language at home, check if you can sit a GCSE in it — easy extra grade.",
            ],
            "proof": "A 5-minute conversation with a native speaker.",
        },
    ],
}

QUOTES = [
    ("We are what we repeatedly do. Excellence, then, is not an act, but a habit.", "Will Durant (summarising Aristotle)"),
    ("The best investment you can make is in yourself.", "Warren Buffett"),
    ("An investment in knowledge pays the best interest.", "Benjamin Franklin"),
    ("Discipline equals freedom.", "Jocko Willink"),
    ("You do not rise to the level of your goals. You fall to the level of your systems.", "James Clear"),
    ("Rule No. 1: Never lose money. Rule No. 2: Never forget rule No. 1.", "Warren Buffett"),
    ("It does not matter how slowly you go as long as you do not stop.", "Confucius"),
    ("Waste no more time arguing what a good man should be. Be one.", "Marcus Aurelius"),
]

LABELS = {"day": "TODAY", "week": "THIS WEEK", "month": "THIS MONTH"}


# --------------------------------------------------------------------------
def load_history():
    if HISTORY_FILE.exists():
        try:
            return json.loads(HISTORY_FILE.read_text())
        except json.JSONDecodeError:
            pass
    return []


def save_history(history):
    HISTORY_FILE.write_text(json.dumps(history, indent=2))


def pick_skill(timeframe, history):
    pool = SKILLS[timeframe]
    rolled = {h["name"] for h in history if h["timeframe"] == timeframe}
    fresh = [s for s in pool if s["name"] not in rolled]
    if not fresh:
        print(f"\n You've rolled every {timeframe} skill — starting the list again.\n")
        fresh = pool
    return random.choice(fresh)


def show(skill, timeframe):
    line = "=" * 64
    quote, author = random.choice(QUOTES)
    print(f"\n{line}\n  \"{quote}\"\n    — {author}\n{line}")
    print(f"\n  SKILL TO LEARN {LABELS[timeframe]}:  {skill['name'].upper()}\n")
    print(f"  WHY IT MATTERS : {skill['why']}")
    print(f"  INCOME         : {skill['income']}\n")
    print("  STEP-BY-STEP")
    for i, step in enumerate(skill["steps"], 1):
        print(f"   {i}. {step}")
    print(f"\n  PROOF YOU DID IT: {skill['proof']}")
    print(f"\n{line}")
    print("  When you finish, run:  python skill_generator.py done")
    print(f"{line}\n")


def show_history(history):
    if not history:
        print("No skills rolled yet.")
        return
    done = sum(h.get("done", False) for h in history)
    print(f"\n{len(history)} skills rolled, {done} completed.\n")
    for h in history:
        tick = "[x]" if h.get("done") else "[ ]"
        print(f" {tick} {h['date']}  {h['timeframe']:<5}  {h['name']}")
    print()


def mark_done(history):
    for h in reversed(history):
        if not h.get("done"):
            h["done"] = True
            save_history(history)
            print(f"Marked done: {h['name']}. Good. Roll the next one.")
            return
    print("Nothing to mark — every rolled skill is already done.")


def main():
    history = load_history()
    arg = sys.argv[1].lower() if len(sys.argv) > 1 else None

    if arg == "history":
        return show_history(history)
    if arg == "done":
        return mark_done(history)

    timeframe = arg
    while timeframe not in SKILLS:
        timeframe = input("Learn something for a (day / week / month)? ").strip().lower()

    skill = pick_skill(timeframe, history)
    history.append({"date": str(date.today()), "timeframe": timeframe,
                    "name": skill["name"], "done": False})
    save_history(history)
    show(skill, timeframe)


if __name__ == "__main__":
    main()
