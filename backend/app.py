from flask import Flask, request, jsonify
from flask_cors import CORS
import sqlite3

app = Flask(__name__)
CORS(app)

DB_FILE = 'database.db'

def get_db_connection():
    conn = sqlite3.connect(DB_FILE)
    conn.row_factory = sqlite3.Row
    return conn

def calculate_returned_and_profit(odds, wager, result):
    returned = 0
    profit = 0
    if result == 'win':
        if odds > 0:
            returned = wager + (wager * odds / 100)
        else:
            returned = wager + (wager * 100 / abs(odds))
        profit = returned - wager
    elif result == 'loss':
        returned = 0
        profit = -wager
    else:  # pending or other
        returned = 0
        profit = 0
    return round(returned, 2), round(profit, 2)

@app.route('/api/bets', methods=['GET'])
def get_bets():
    conn = get_db_connection()
    bets = conn.execute('SELECT * FROM bets').fetchall()
    conn.close()
    return jsonify([dict(bet) for bet in bets])

@app.route('/api/bets', methods=['POST'])
def add_bet():
    data = request.get_json()

    date = data['date']
    description = data['description']
    odds = int(data['odds'])
    wager = float(data['wager'])
    result = data.get('result', 'pending')

    returned, profit = calculate_returned_and_profit(odds, wager, result)

    conn = get_db_connection()
    cursor = conn.cursor()
    cursor.execute(
        'INSERT INTO bets (date, description, odds, wager, result, returned, profit) VALUES (?, ?, ?, ?, ?, ?, ?)',
        (date, description, odds, wager, result, returned, profit),
    )
    conn.commit()
    bet_id = cursor.lastrowid
    conn.close()

    return jsonify({'id': bet_id}), 201

@app.route('/api/bets/<int:bet_id>', methods=['PUT'])
def update_bet(bet_id):
    data = request.get_json()

    date = data['date']
    description = data['description']
    odds = int(data['odds'])
    wager = float(data['wager'])
    result = data.get('result', 'pending')

    returned, profit = calculate_returned_and_profit(odds, wager, result)

    conn = get_db_connection()
    conn.execute(
        'UPDATE bets SET date=?, description=?, odds=?, wager=?, result=?, returned=?, profit=? WHERE id=?',
        (date, description, odds, wager, result, returned, profit, bet_id),
    )
    conn.commit()
    conn.close()

    return jsonify({'status': 'success'})

@app.route('/api/bets/<int:bet_id>', methods=['DELETE'])
def delete_bet(bet_id):
    conn = get_db_connection()
    conn.execute('DELETE FROM bets WHERE id=?', (bet_id,))
    conn.commit()
    conn.close()
    return jsonify({'status': 'deleted'})

@app.route('/api/summary', methods=['GET'])
def get_summary():
    conn = get_db_connection()

    stats = conn.execute('''
        SELECT
            SUM(CASE WHEN result = 'win' THEN 1 ELSE 0 END) AS wins,
            SUM(CASE WHEN result = 'loss' THEN 1 ELSE 0 END) AS losses,
            SUM(CASE WHEN result = 'pending' THEN 1 ELSE 0 END) AS pending,
            SUM(profit) AS total_profit
        FROM bets
    ''').fetchone()

    conn.close()

    summary = {
        'wins': stats['wins'] or 0,
        'losses': stats['losses'] or 0,
        'pending': stats['pending'] or 0,
        'total_profit': round(stats['total_profit'] or 0, 2)
    }

    return jsonify(summary)

if __name__ == '__main__':
    app.run(host='0.0.0.0', port=5050, debug=True)

