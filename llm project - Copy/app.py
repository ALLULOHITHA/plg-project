import os
import json
from flask import Flask, render_template, request, redirect, url_for, session, flash, jsonify
from flask_sqlalchemy import SQLAlchemy
from werkzeug.security import generate_password_hash, check_password_hash
from dotenv import load_dotenv
from groq import Groq

# Load environment variables
load_dotenv()

# Flask setup
app = Flask(__name__)
app.secret_key = os.urandom(24)

app.config['SQLALCHEMY_DATABASE_URI'] = 'sqlite:///users.db'
app.config['SQLALCHEMY_TRACK_MODIFICATIONS'] = False

db = SQLAlchemy(app)

# -----------------------------
# Groq Configuration
# -----------------------------

GROQ_API_KEY = os.getenv("GROQ_API_KEY")

if not GROQ_API_KEY:
    raise ValueError("GROQ_API_KEY not found in .env file")

client = Groq(api_key=GROQ_API_KEY)

# -----------------------------
# Database Model
# -----------------------------

class User(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    username = db.Column(db.String(100), unique=True, nullable=False)
    password_hash = db.Column(db.String(200), nullable=False)

# -----------------------------
# Routes
# -----------------------------

@app.route('/')
def index():
    if 'user_id' in session:
        return redirect(url_for('dashboard'))
    return redirect(url_for('login'))


@app.route('/login', methods=['GET','POST'])
def login():

    if request.method == 'POST':

        username = request.form['username']
        password = request.form['password']

        user = User.query.filter_by(username=username).first()

        if user and check_password_hash(user.password_hash,password):

            session['user_id'] = user.id
            session['username'] = user.username

            return redirect(url_for('dashboard'))

        else:
            flash("Invalid username or password")

    return render_template("login.html")


@app.route('/register', methods=['GET','POST'])
def register():

    if request.method == 'POST':

        username = request.form['username']
        password = request.form['password']

        if User.query.filter_by(username=username).first():
            flash("Username already exists")
            return redirect(url_for('register'))

        new_user = User(
            username=username,
            password_hash=generate_password_hash(password)
        )

        db.session.add(new_user)
        db.session.commit()

        flash("Registration successful")
        return redirect(url_for('login'))

    return render_template("register.html")


@app.route('/logout')
def logout():

    session.clear()
    return redirect(url_for('login'))


@app.route('/dashboard')
def dashboard():

    if 'user_id' not in session:
        return redirect(url_for('login'))

    return render_template("dashboard.html", username=session['username'])


# -----------------------------
# Generate Project Idea
# -----------------------------

@app.route('/generate', methods=['POST'])
def generate():

    if 'user_id' not in session:
        return jsonify({'error':'Unauthorized'}),401

    data = request.json

    course = data.get("course")
    branch = data.get("branch")
    level = data.get("level")

    prompt = f"""
Generate 20 distinct academic mini project ideas.

Course: {course}
Branch: {branch}
Level: {level}

Return ONLY valid JSON in this format as a list of objects:

[
  {{
    "title":"Project Title",
    "description":"Detailed description",
    "technologies":["tech1","tech2","tech3"],
    "reasoning":"why suitable"
  }},
  {{
    "title":"Project Title 2",
    ...
  }},
  {{
    ...
  }}
]

Return raw JSON only without any markdown formatting block like ```json or anything else. Just the raw string starting with [ and ending with ].
"""

    try:

        response = client.chat.completions.create(
            model="llama-3.1-8b-instant",
            messages=[
                {"role":"user","content":prompt}
            ],
            temperature=0.7
        )

        text = response.choices[0].message.content.strip()

        # Remove markdown if present
        if "```" in text:
            text = text.split("```")[1]

        project = json.loads(text)

        return jsonify(project)

    except Exception as e:
        return jsonify({"error":str(e)}),500


# -----------------------------
# Run App
# -----------------------------

if __name__ == "__main__":

    with app.app_context():
        db.create_all()

    app.run(debug=True,port=5000)