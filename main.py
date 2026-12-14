from datetime import datetime
from google.cloud import datastore
from google.cloud.datastore.query import PropertyFilter
from flask import Flask, render_template
from flask import Flask, render_template, request
from flask import Flask
from flask_cors import CORS
from flask import jsonify, session
from authlib.integrations.flask_client import OAuth
from flask import url_for, redirect
import os # for using env stuff
from dotenv import load_dotenv # enviornment stuff
from functools import wraps # for wrapper
from flask import session
from flask import g
from datetime import datetime, timedelta
from flask import Flask, jsonify, render_template, request
from flask import Flask, jsonify, render_template, request, send_from_directory

# constants to help with debugging in case misspell, it doesn't give route error
APPOINTMENTS = 'appointments'
RESERVATIONS = 'reservations'
USERS = 'users'
REQUEST_MISSING_ATTRIBUTE = {"Error": "The request body is missing at least one of the required attributes"}
APPOINTMENT_NOT_FOUND = {"Error": "No appointment with this appointment_id exists"}
USER_NOT_FOUND = {"Error": "No user with this user_id exists"}
RESERVATION_NOT_FOUND = {"Error": "No reservation with this reservation_id exists"}
CLINICS = 'clinics'


app = Flask(__name__, static_folder="frontend/dist", static_url_path="")

load_dotenv()
client_id = os.getenv("CLIENT_ID")
secret_key = os.getenv("CLIENT_SECRET")
app.secret_key = os.getenv("APP_SECRET_KEY")
BACKEND_URL = os.getenv("BACKEND_URL")
FRONTEND_URL = os.getenv("FRONTEND_URL")


CORS(app, 
     origins=[FRONTEND_URL],
     supports_credentials=True)

client = datastore.Client(project='smart-spay-neuter-dispatcher')


# credit https://docs.authlib.org/en/stable/oauth2/client/web/flask.html
oauth = OAuth(app)
oauth.register(
    'google',
    client_id = client_id,
    client_secret = secret_key,
    server_metadata_url='https://accounts.google.com/.well-known/openid-configuration',
    client_kwargs={'scope': 'openid profile email'}
)

@app.route("/")
def index():
    return send_from_directory(app.static_folder, "index.html")

# credit: https://www.itflashcards.com/cheatsheets/flask/
@app.before_request
def load_user():
    user_id = session.get("user")
    g.user = user_id

# credit: https://www.itflashcards.com/cheatsheets/flask/
app.config.update(
    SESSION_COOKIE_SECURE=False, # TODO change back to true when not local
    SESSION_COOKIE_HTTPONLY=True,
    SESSION_COOKIE_SAMESITE="Lax",
    SESSION_COOKIE_NAME="myapp_session",
)

####################################### OAUTH #####################################################
# credit: https://docs.authlib.org/en/stable/oauth2/client/web/flask.html
@app.route('/api/login')
def login():
    role = request.args.get('role')
    session['role'] = role
    redirect_uri = url_for('authorize', _external=True)
    return oauth.google.authorize_redirect(redirect_uri, prompt="select_account")

# credit: https://www.geeksforgeeks.org/python/decorators-in-python/ 
def login_required(func):
    @wraps(func)
    def wrapper(*args, **kwargs):
        if not session.get('user_id'):
            return jsonify({"Error": "Unauthorized"}), 401
        return func(*args, **kwargs)
    return wrapper

# credit: https://testdriven.io/blog/flask-spa-auth/ 
@app.route("/api/data", methods=["GET"])
@login_required
def user_data():
    user_id = session.get('user_id')
    if user_id:
        return jsonify(
            {"first_name": session.get('first_name'),
            "last_name": session.get('last_name'),
            'user_email': session.get('user_email'),
            'user_id': user_id,
            'role': session.get('role')
            })
    else:
        return jsonify({'logged_in': False}), 401

# credit: https://testdriven.io/blog/flask-spa-auth/ 
@app.route("/api/getsession")
def check_session():
    if session.get('user_id'):
        return jsonify({"login": True})
    return jsonify({"login": False})

# get current user https://testdriven.io/blog/flask-spa-auth/ 
# def get_user(user_id: int):
#    for user in users:
#        if int(user["id"]) == int(user_id):
#            return user
#    return None

# credit: https://docs.authlib.org/en/stable/oauth2/client/web/flask.html
@app.route('/authorize')
def authorize():
    token = oauth.google.authorize_access_token()
    userinfo = token['userinfo']
    session['user_id'] = userinfo['sub'] # sub = userid?
    # do something with the token and profile
    # see if user id is already registered?
    saved_user_id_key = client.key(USERS, session['user_id'])
    saved_user_id = client.get(saved_user_id_key)
    if saved_user_id is None: # no user saved, store it in database
        new_key = client.key(USERS, userinfo['sub'])
        new_profile = datastore.Entity(key=new_key)
        new_profile['user_email'] = userinfo['email']
        new_profile['first_name'] = userinfo.get('given_name')
        new_profile['last_name'] = userinfo.get('family_name')
        new_profile['role'] = session['role']
        client.put(new_profile)
    print(client.project)
    print(client.get(client.key(USERS, '105634907246656913667')))
    # now whether or not user exists or not, gather their info from database?
    session['user_email'] = userinfo['email']
    session['first_name'] = userinfo.get('given_name')
    session['last_name'] = userinfo.get('family_name')
    return redirect(FRONTEND_URL + '/profile') # redirect to the profile page


# credit: https://docs.authlib.org/en/stable/oauth2/client/web/flask.html
@app.route('/logout')
#@login_required
def logout():
    # Retrieve the ID token you stored during login
    #id_token = session.pop('id_token', None)
    #session.pop("user_id", None)
    session.clear()
    # credit: https://www.itflashcards.com/cheatsheets/flask/ 
    #session.permanent = True                       # respects PERMANENT_SESSION_LIFETIME
    #app.config["PERMANENT_SESSION_LIFETIME"] = timedelta(days=7)
    return redirect(
        FRONTEND_URL + '/login'
    )

# credit https://docs.authlib.org/en/stable/oauth2/client/web/flask.html
@app.route('/logged-out')
def logged_out():
    state_data = oauth.google.validate_logout_response()
    return 'You have been logged out.'


# references for following API requests: https://canvas.oregonstate.edu/courses/2061616/pages/exploration-crud-operations-in-datastore?module_item_id=27019561
############################## APPOINTMENTS ################################################

# Note- each day has x many appointments all with the same check-in time.
# id should be the clinicID + date, and only info that is needed is the check-in time and the appointment slot count

# CREATE AN APPOINTMENT
@app.route('/' + APPOINTMENTS, methods=["POST"])
@login_required
def post_appointment():
    content = request.get_json()
    required_content=['clinic_id', 'date', 'time', 'total_slots']
    # make sure body has all the content before attempting to add
    if body_has_content(content, required_content) is False:
        return REQUEST_MISSING_ATTRIBUTE, 400
    # make new key for database
    new_key = client.key(APPOINTMENTS)
    new_appointment = datastore.Entity(key=new_key)
    new_appointment.update({
        'clinic_id': str(content['clinic_id']),
        'date': content['date'],
        'time': content['time'],
        'total_cancellations': 0,
        'filled_cancellations': 0,
        'total_slots': content['total_slots'],
        'slots_available': content['total_slots'], # start slots available with the original total slots
        'total_waitlisted': 0 # initialize the waitlist/cancellation data to 0
    })
    client.put(new_appointment)
    new_appointment['id'] = new_appointment.key.id
    return (new_appointment, 201)


# GET AN APPOINTMENT
@app.route('/' + 'appointment' + '/<int:id>', methods=["GET"])
@login_required
def get_appointment(id):
    appointment_key = client.key(APPOINTMENTS, id)
    appointment = client.get(appointment_key)
    if appointment is None:
        return APPOINTMENT_NOT_FOUND, 404
    appointment['id'] = appointment.key.id
    return appointment, 200

# GET ALL APPOINTMENTS FOR A CLINIC ID
@app.route('/' + APPOINTMENTS + '/<string:id>', methods=['GET'])
@login_required
def get_all_appointments(id):
    query = client.query(kind=APPOINTMENTS)
    query.add_filter(filter=PropertyFilter("clinic_id", "=", id))
    results = list(query.fetch())
    events = [] # format for the calendar library in frontend to use

    for r in results:
        r['id'] = r.key.id
        events.append({
            'id': r['id'],
            # format the title for the event array which only takes a title and a date
            "title": (
                f"{r.get('slots_available')}/{r.get('total_slots')} Slots Available,\n"
                f"Intake Time: {r.get('time')},\n"
                f"{r.get('total_waitlisted')} Clients on Waitlist,\n"
                f"{r.get('filled_cancellations')}/{r.get('total_cancellations')} Cancellations Filled\n"
            ),
            # send the data about waitlists/cancellations per day
            "date": r['date'],
            'filled_cancellations': r['filled_cancellations'],
            'total_cancellations': r['total_cancellations'],
            'total_waitlisted': r['total_waitlisted']
        })
    return events, 200


# EDIT AN APPOINTMENT
@app.route('/' + APPOINTMENTS + '/<int:id>', methods=['PUT'])
@login_required
def put_appointment(id):    
    content = request.get_json()
    appointment_key = client.key(APPOINTMENTS, id)
    appointment = client.get(appointment_key)
    # make sure appointment id even exists
    if appointment is None:
        return APPOINTMENT_NOT_FOUND, 404
    # make sure the body has all the required content in it before editing
    required_content = ['clinic_id', 'date']
    if body_has_content(content, required_content) is False:
        return REQUEST_MISSING_ATTRIBUTE, 400
    # it exists and has required content to edit
    appointment.update({
        'clinic_id': int(content['clinic_id']),
        'date': content['date'],
        'time': content['time'],
        'total_slots': content['total_slots'],
        'slots_available': content['slots_available']
    })
    client.put(appointment)
    appointment['id'] = appointment.key.id
    return appointment, 200


# DELETE AN APPOINTMENT
@app.route('/' + APPOINTMENTS + '/<int:id>', methods=['DELETE'])
@login_required
def delete_appointment(id):
    appointment_key = client.key(APPOINTMENTS, id)
    appointment = client.get(appointment_key)
    # make sure appointment even exists
    if not appointment:
        return APPOINTMENT_NOT_FOUND, 404
    client.delete(appointment_key)
    return appointment, 204

############################### USERS ################################################
# CREATE A USER- note: this function is not in use
@app.route('/' + USERS, methods=["POST"])
@login_required
def create_user():
    content = request.get_json()
    required_content = ['first_name', 'last_name', 'email', 'phone', 'address', 'role']
    # make sure body has all the content before attempting to add
    if body_has_content(content, required_content) is False:
        return REQUEST_MISSING_ATTRIBUTE, 400
    # make new key for database
    new_key = client.key(USERS)
    new_user = datastore.Entity(key=new_key)
    new_user.update({
        'first_name': content['first_name'],
        'last_name': content['last_name'],
        'email': content['email'],
        'phone': content['phone'],
        'address': content['address'],
        'role': content['role']
    })
    client.put(new_user)
    new_user['id'] = new_user.key.id
    return (new_user, 201)

# GET A USER
@app.route('/' + USERS + '/<int:id>', methods=["GET"])
@login_required
def get_user(id):
    user_key = client.key(USERS, id)
    users = client.get(user_key)
    if users is None:
        return USER_NOT_FOUND, 404
    users['id'] = users.key.id
    #print(f"USER ID !!!!!!!!!!!!!!: {users.key.id}")
    return users, 200

# GET ALL USERS
@app.route('/' + USERS, methods=["GET"])
@login_required
def get_users():
    query = client.query(kind=USERS)
    results = list(query.fetch())
    for r in results:
        r['id'] = r.key.id
    return results, 200


# GET ALL CLINICS
@app.route('/' + CLINICS, methods=["GET"])
@login_required
def get_clinics():
    query = client.query(kind=USERS)
    query.add_filter(filter=PropertyFilter('role', '=', 'clinic'))
    results = list(query.fetch())
    for r in results:
        r['id'] = r.key.id_or_name
    return results, 200


# EDIT A USER
@app.route('/' + USERS + '/<int:id>', methods = ['PUT'])
@login_required
def put_user(id):
    content = request.get_json()
    required_content = ['first_name', 'last_name', 'email', 'phone', 'address']
    # make sure body has all the content before attempting to add
    if body_has_content(content, required_content) is False:
        return REQUEST_MISSING_ATTRIBUTE, 400
    # get the user key
    user_key = client.key(USERS, id)
    user = client.get(user_key)
    if user is None:
        return USER_NOT_FOUND, 404
    user.update({
        'first_name': content['first_name'],
        'last_name': content['last_name'],
        'email': content['email'],
        'phone': content['phone'],
        'address': content['address'],
        'role': content['role']
    })
    client.put(user)
    user['id'] = user.key.id
    return (user, 200)

# DELETE A USER
@app.route('/' + USERS + '/<int:id>', methods = ['DELETE'])
@login_required
def delete_user(id):
    user_key = client.key(USERS, id)
    user = client.get(user_key)
    # make sure it exists first
    if user is None:
        return USER_NOT_FOUND, 404
    client.delete(user_key)
    return user, 204
    
############################### RESERVATIONS ########################################
# Create a Reservation
@app.route('/' + RESERVATIONS, methods = ["POST"])
@login_required
def create_reservation():
    content = request.get_json()
    required_content = ['user_id', 'appointment_id', 'patient_details']
    # make sure body has content before adding
    if body_has_content(content, required_content) is False:
        return REQUEST_MISSING_ATTRIBUTE, 400
    # TODO check that patient_details also has content
    
    # get the appointment to save the appointment ID into the reservation data
    appointment_key = client.key(APPOINTMENTS, int(content['appointment_id']))
    appointment = client.get(appointment_key)
    if appointment is None:
        return APPOINTMENT_NOT_FOUND, 404

    # check if appointment slots all filled, if so, add to waitlist instead
    if appointment['slots_available'] < 1:
        # set status to waitlisted
        new_key = client.key(RESERVATIONS)
        new_reservation = datastore.Entity(key=new_key)
        # calculate priority score
        priority_score = calculate_priority_score(content['patient_details'])
        new_reservation.update({
            'user_id': content['user_id'],
            'appointment_id': content['appointment_id'],
            'patient_details': content['patient_details'],
            'status': 'waitlisted',
            'priority_score': priority_score,
            'first_name': content.get('first_name') or "User has no first name provided",
            'last_name': content.get('last_name') or 'User has no last name provided',
            'user_email': content.get('user_email') or 'User has no email provided',        
            })
        # increase the waitlisted amount on the appointments data and update it
        appointment['total_waitlisted'] += 1
    else: 
        new_key = client.key(RESERVATIONS)
        new_reservation = datastore.Entity(key=new_key)
        new_reservation.update({
            'user_id': content['user_id'],
            'appointment_id': content['appointment_id'],
            'patient_details': content['patient_details'],
            'status': 'active', # set the status to "active" (not cancelled or waitlisted)
            'first_name': content.get('first_name') or "User has no first name provided",
            'last_name': content.get('last_name') or 'User has no last name provided, or user is a Clinic',
            'user_email': content.get('user_email') or 'User has no email provided', 
        })
        # decrement the available appointment count
        appointment['slots_available'] -= 1
    new_reservation['clinic_id'] = appointment['clinic_id']
    client.put(new_reservation)
    client.put(appointment)
    new_reservation['id'] = new_reservation.key.id
    return (new_reservation, 201)


def calculate_priority_score(patient_details):
    gender = patient_details['gender']
    age = patient_details['age']
    underweight = patient_details['underweight']
    long_distance_travel = patient_details['long_distance_travel']
    distance_from_clinic = patient_details['distance_from_clinic']
    feral = patient_details['feral']
    points = 0
    if gender in ('female','f','girl','Female'):
        points += 10
    if age < 1:
        points += 10
    if underweight in ('yes','Yes','y','Y','YES'):
        points += 10
    if feral in ('yes','Yes','y','Y','YES'):
        points += 10
    if long_distance_travel in ('yes','Yes','y','Y','YES'):
        points += 5
    if distance_from_clinic >= 20:
        points += 1
    return points
    
# GET A RESERVATION
@app.route('/' + RESERVATIONS + '/<int:id>', methods=['GET'])
@login_required
def get_reservation(id):
    reservation_key = client.key(RESERVATIONS, id)
    reservation = client.get(reservation_key)
    if reservation is None:
        return RESERVATION_NOT_FOUND, 404
    reservation['id'] = reservation.key.id
    return reservation, 200

# EDIT A RESERVATION
@app.route('/' + RESERVATIONS, methods = ["PUT"])
@login_required
def put_reservation():
    content = request.get_json()
    required_content = ['user_id', 'clinic_id', 'appointment_id', 'patient_details', 'date', 'time']
    # make sure body has content before adding
    if body_has_content(content, required_content) is False:
        return REQUEST_MISSING_ATTRIBUTE, 400
    reservation_key = client.key(RESERVATIONS)
    reservation = datastore.Entity(key=reservation_key)
    # make sure reservation exists before editing
    if reservation is None:
        return RESERVATION_NOT_FOUND, 404
    reservation.update({
        'user_id': int(content['user_id']),
        'clinic_id': int(content['clinic_id']),
        'appointment_id': content['appointment_id'],
        'patient_details': content['patient_details'],
        'date': content['date'],
        'time': content['time']
    })
    client.put(reservation)
    reservation['id'] = reservation.key.id
    return (reservation, 200)

# LIST A USER'S RESERVATIONS
@app.route('/' + USERS + '/<string:user_id>/' + RESERVATIONS, methods=['GET'])
@login_required
def list_users_reservations(user_id):
    query = client.query(kind=RESERVATIONS)
    query.add_filter(filter=PropertyFilter('user_id', '=', user_id))
    results = list(query.fetch())
    for r in results:
        r['id'] = r.key.id
    return results, 200

# LIST A CLINIC'S RESERVATIONS
@app.route('/' + CLINICS + '/<string:clinic_id>/' + RESERVATIONS, methods=['GET'])
@login_required
def list_clinics_reservations(clinic_id):
    query = client.query(kind=RESERVATIONS)
    query.add_filter('clinic_id', '=', clinic_id)
    results = list(query.fetch())
    for r in results:
        r['id'] = r.key.id
    results.sort(key=lambda r: int(r.get('priority_score') or 0), reverse=True)
    return results, 200

# CANCEL A RESERVATION
# doesn't delete it, just sets its status to deleted
@app.route('/' + RESERVATIONS + '/cancel/<int:id>', methods=["PUT"])
@login_required
def cancel_reservation(id):
    reservation_key = client.key(RESERVATIONS, id)
    reservation = client.get(reservation_key)
    if reservation is None:
        return RESERVATION_NOT_FOUND, 404
    # get the appointment to change its data
    appointment_key = client.key(APPOINTMENTS, int(reservation['appointment_id']))
    appointment = client.get(appointment_key)
    if appointment is None:
        return APPOINTMENT_NOT_FOUND, 404
    # reservation is not waitlisted, so it needs to trigger waitlist logic since a slot opened up
    if reservation['status'] != 'waitlisted':
        reservation['status'] = 'cancelled'
        client.put(reservation)
        # add +1 to the cancellations statistics for that appointment
        appointment['total_cancellations'] = int(appointment.get('total_cancellations'))
        appointment['total_cancellations'] += 1
        # check if clinic is at max capacity for that day
        if appointment['slots_available'] < 1:
            # at max capacity, add first priority waitlist client
            # get all reservations for an appointment if the status is waitlisted
            query = client.query(kind=RESERVATIONS)
            query.add_filter(filter=PropertyFilter('appointment_id', '=', reservation['appointment_id']))
            results = list(query.fetch())
            waitlistedReservations = []
            # go through the results IF they are "waitlisted" status, add to new array
            for r in results:
                if r['status'] == 'waitlisted':
                    r['id'] = r.key.id
                    waitlistedReservations.append(r)
            # if the waitlist is empty:
            if not waitlistedReservations:
                # just increase the available appointment slots, no one from waitlist to add
                appointment['slots_available'] += 1
            # if there was someone on the waitlist, add them to active reservations
            else:
                # sort the results, highest result wins
                waitlistedReservations.sort(key=lambda r: int(r.get('priority_score') or 0), reverse=True)
                winner = waitlistedReservations[0]
                # if waitlisted client filled, increase appointment's filled_cancellations. DO NOT increase available appointments
                appointment['filled_cancellations'] += 1
                # since a waitlisted client has been set to active, decrease the pending waitlist count
                appointment['total_waitlisted'] -= 1
                winner['status'] = 'active'
                # put the winning reservation back with any updated details
                client.put(winner)
        else:
            # but make sure that the total slots won't be overflown
            if (appointment['slots_available'] + 1) <= appointment['total_slots']:
                # if the appointment slots are not full, just increase the available slots
                appointment['slots_available'] += 1
    # if it's just waitlisted, just delete it?
    if reservation['status'] == 'waitlisted':
        # decrease waitlisted amount
        appointment['total_waitlisted'] -= 1
        delete_reservation(id)
    elif reservation is None:
        return {'Error': 'Could not cancel reservation'}, 404 
    # put the appointmnet back with any updated details
    client.put(appointment)
    return reservation, 204

# DELETE A RESERVATION
@app.route('/' + RESERVATIONS + '/<int:id>', methods=["DELETE"])
@login_required
def delete_reservation(id):
    reservation_key = client.key(RESERVATIONS, id)
    reservation = datastore.Entity(key=reservation_key)
    # make sure reservation exists before deleting
    if reservation is None:
        return (RESERVATION_NOT_FOUND, 404)
    # 
    client.delete(reservation_key)
    return reservation, 204


############################### HELPER FUNCTIONS #####################################

def body_has_content(content, required_content):
    # MAKE SURE BODY IS NOT MISSING REQUIRED CONTENT
    for attribute in required_content:
        if attribute not in content:
            return False
    return True

# Source - https://stackoverflow.com/a/34067710
# Posted by drsealks, modified by community. See post 'Timeline' for change history
# Retrieved 2026-12-13, License - CC BY-SA 4.0
@app.after_request
def add_header(r):
    """
    Add headers to both force latest IE rendering engine or Chrome Frame,
    and also to cache the rendered page for 10 minutes.
    """
    r.headers["Cache-Control"] = "no-cache, no-store, must-revalidate, public, max-age=0"
    r.headers["Pragma"] = "no-cache"
    r.headers["Expires"] = "0"
    return r

@app.errorhandler(404)
def page_not_found(e):
    return send_from_directory("frontend/dist", "index.html")

if __name__ == "__main__":
    # only for local running
    app.run(host="127.0.0.1", port=8001, debug=True, use_reloader=True)