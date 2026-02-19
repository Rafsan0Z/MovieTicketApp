import './config.mjs';
import './db.mjs';
import * as auth from './auth.mjs';
import mongoose from 'mongoose';
import sanitize from 'mongo-sanitize';

import express from 'express';
import session from 'express-session';
import path from 'path'
import { fileURLToPath } from 'url';
import bodyParser from 'body-parser';
import Handlebars from 'hbs';
import * as notifier from 'node-notifier';
//import asyncHelpers from 'handlebars-async-helpers';

import fs from 'fs';
import multer from 'multer';

const app = express();
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

app.set('view engine', 'hbs');

app.use(express.static(path.join(__dirname)));
//app.use(bodyParser.json());

app.use(session({

    secret: 'secret',
    resave: false,
    saveUnitialized: true,
    
}));
app.use(express.urlencoded({ extended: false }));

// middleware for user login and registration

app.use((req, res, next) => {

    res.locals.user = req.session.user;
    next();


});

// end of login and registration middleware

const days = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thrusday', 'Friday', 'Saturday'];
const months = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'Decemeber'];

const Movie = mongoose.model('Movie');
const User = mongoose.model('User');
const FeedBack = mongoose.model('Feedback');

Handlebars.registerHelper('sort', function (duration) {

    const hour = Math.floor(duration / 60);
    const min = duration % 60
    let multiple = "";

    if (hour > 1) multiple += "s";

    const result = hour + "hour" + multiple + ", " + min + " minutes";

    return result;

});

Handlebars.registerHelper('getMonth', (date) => {

    const dateObj = new Date(date);
    return dateObj.getMonth() + 1 + '-' + (dateObj.getDate() + 1) + '-' + dateObj.getFullYear();


});

Handlebars.registerHelper('endDate', (date) => {
    const dateObj = new Date(date);
    dateObj.setDate(dateObj.getDate() + 30);
    let result = "";
    result += dateObj.getFullYear() + '-';
    if (dateObj.getMonth() < 9) result += '0' + (dateObj.getMonth() + 1) + '-';
    else result += (dateObj.getMonth() + 1) + '-';
    if (dateObj.getDate() < 9) result += '0' + (dateObj.getDate() + 1);
    else result += (dateObj.getDate() + 1);
    result += 'T23:59';
    return result;

});
Handlebars.registerHelper('startDate', (date) => {

    const dateObj = new Date(date);
    let result = "";
    result += dateObj.getFullYear() + '-';
    if (dateObj.getMonth() < 9) result += '0' + (dateObj.getMonth() + 1) + '-';
    else result += (dateObj.getMonth() + 1) + '-';
    if (dateObj.getDate() < 9) result += '0' + (dateObj.getDate() + 1);
    else result += (dateObj.getDate() + 1);
    result += 'T00:00';
    return result;

});

Handlebars.registerHelper('displayTime', (date) => {

    const dateObj = new Date(date);
    let result = '';
    result += days[dateObj.getDay()] + " the ";
    result += (dateObj.getDate() + 1) + "st of ";
    result += months[dateObj.getMonth()];
    let hour = dateObj.getHours();
    let oclock = 'am';
    if (hour > 12) {
        hour = hour - 12;
        oclock = 'pm';
    }
    result += " at " + hour + ":" + dateObj.getMinutes() + oclock;
    return result;

});

const generateSeats = () => {

    let result = [];
    const rows = ['A', 'B', 'C', 'D', 'E', 'F'];

    rows.forEach((row) => {

        for (let i = 1; i <= 10; i++) {

            result.push(row + i);

        }

    });

    return result;
}

// ---- Preseting default movies into the database
const defaultFiles = fs.readdirSync(__dirname + "/Images");
defaultFiles.sort();
const DefaultValues = process.env.DEFAULTMOVIES.split(", ").sort();
const defaultMovies = [];
const defaultDuration = [];
const defaultRating = [];
const defaultDates = [];

DefaultValues.forEach((each) => {

    const store = each.split(">");
    defaultMovies.push(store[0]);
    defaultDuration.push(store[1]);
    defaultRating.push(store[2]);
    defaultDates.push(store[3]);

});

defaultFiles.forEach(async (file) => {

    const parsed = path.parse(file);
    let check = defaultMovies[0]; // taken as initial check in case we have more movies than the default number of movies
    let noSpaceName = '';
    if(check != undefined) noSpaceName = defaultMovies[0].replaceAll(/\s/g, "").replaceAll(":", "");
    check = parsed.name.localeCompare(noSpaceName);

    console.log(noSpaceName, "and", check, parsed.name);

    let titleName = '';
    let duration = 0;
    let rating = 'R';
    let seats = [];
    let releaseDate = '2000-01-10';

    if (check != 0) {

        const find = await Movie.find({ filename: parsed.base });
        titleName = find[0].name;
        duration = find[0].duration;
        rating = find[0].rating;
        seats = find[0].seats;
        releaseDate = find[0].releaseDate;

    }
    else {
        titleName = defaultMovies.shift();
        duration = defaultDuration.shift();
        rating = defaultRating.shift();
        releaseDate = defaultDates.shift();
        seats = generateSeats();

    }

    const entryObj = {

        name: titleName,
        rated: rating,
        releaseDate: releaseDate,

        seats: seats,

        duration: +duration,
        image: {

            data: fs.readFileSync(path.join(__dirname + "/Images/" + parsed.base)),
            contentType: 'image/png'

        },
        filename: parsed.base

    };


    const test = await Movie.find({filename: parsed.base}); // key search issue lies here
    if (test.length == 0) {
        const newMovie = new Movie(entryObj);
        await newMovie.save();

    }


});

// ---- End of default movies presets

const storage = multer.diskStorage({

    destination: (req, file, cb) => {
        cb(null, 'Images');
    },
    filename: (req, file, cb) => {
        //let filename = file.originalname;
        const filename = req.body.name.replaceAll(/\s/g, "").replaceAll(":","") + ".png";
        req.body.filename = filename;
        console.log(req.body.filename);
        cb(null, filename);
    }

});

const checkFile = (req, file, cb) => {

    if (file.mimetype == "image/png") cb(null, true);
    else {
        req.session.error = { message: "Incorrect file type" };
        cb(null, false);
    }

}

const upload = multer({ storage: storage, fileFilter: checkFile});


// -- this start the user management section, everything will be here

app.get("/userinfo", async (req, res) => {

    let admin = false;
    const userFind = await User.find({ password: req.session.user.password });
    req.session.user = userFind[0];
    if (req.session.user && req.session.user.username.indexOf("Admin") != -1) admin = true;
    res.render('userinfoPage', {user: req.session.user, admin: admin});


});

app.post("/userinfo", (req, res) => {

    console.log(req.session.user);
    auth.endAuthenticatedSession(req);
    res.redirect("/");
    

})

app.get("/login", (req, res) => {

    res.render("loginPage", { error: req.session.error });
    req.session.error = null;

});

app.post('/login', async (req, res) => {

    try {

        const user = await auth.login(sanitize(req.body.username), req.body.password);
        await auth.startAuthenticatedSession(req,user);
        res.redirect("/");


    } catch (err) {

        req.session.error = err;
        res.redirect("/login");

    }

});

app.get("/register", (req, res) => {

    res.render("registerPage", { user: req.session.user, error: req.session.error });
    req.session.error = null;

});

app.post("/register", async (req, res) => {

    try {

        const newUser = await auth.register(

            sanitize(req.body.username),
            sanitize(req.body.email),
            req.body.password

        );
        await auth.startAuthenticatedSession(req, newUser);
        res.redirect("/register");
    } catch (err) {

        req.session.error = err;
        res.redirect('/register');

    }


});


// -- easily comment out or delete the section here in case of bad bugs


// -- start of feedback and about pages

app.get("/about", (req, res) => {


    res.render("aboutPage", {user: req.session.user});


});

app.get("/feedback", async (req, res) => {

    const AllFeedbacks = await FeedBack.find({}).populate('user');
    res.render("feedbackPage", { feedback: AllFeedbacks, user: req.session.user});


});


app.post("/feedback", async (req, res) => {

    const entryObj = {

        user: req.session.user,
        feedback: req.body.response

    }
    let newFeedback = new FeedBack(entryObj);
    if (req.session.user) newFeedback.populate('user');
    await newFeedback.save();
    res.redirect("/feedback");

});

// -- end of feedback and about pages

app.get("/tickets", async (req, res) => {

    if (req.session.storage && req.session.storage.state) {

        const movie = await Movie.find({ name: req.session.storage.name });
        const index = movie[0].seats.indexOf(req.session.storage.seat);
        movie[0].seats.splice(index, index + 1);
        await movie[0].save();

        const user = await User.find({ password: req.session.user.password });
        user[0].movieWatched += 1;
        user[0].movieList.push({ Movie: movie[0].name, Seat: req.session.storage.seat, Date: req.session.storage.date });
        await user[0].save();
        req.session.user = user[0];

        res.render("Submit", { purchase: true, user: req.session.user });

    }
    else {
        const test = req.session.storage;
        const movie = await Movie.find({ name: test.name });
        test.seats = movie[0].seats;
        res.render("Submit", { purchase: false, movie: movie[0], user: req.session.user });
    }


});

app.post("/tickets", (req, res) => {
    if (req.body.date) {

        req.session.storage = {

            name: req.body.name,
            seat: req.body.seat,
            date: req.body.date,
            state: 'purchase'

        };

    }
    else {
        let test = JSON.parse(Object.keys(req.body)[0]);
        req.session.storage = test;
    }
    res.redirect("/tickets");

});

app.get('/', async (req, res) => {

    const item = await Movie.find({});
    let admin = false;
    const date = new Date(item[0].releaseDate);
    date.setDate(date.getDate() + 30);
    if (req.session.user && req.session.user.username.indexOf("Admin") != -1) admin = true;
    res.render('ImagePage', { admin: admin, items: item, user: req.session.user, error: req.session.error });
    req.session.error = null;

});

app.post('/', upload.single('image'), async (req, res, err) => {
        if (req.file) {
            const obj = {

                name: req.body.name,
                rated: req.body.rating,
                releaseDate: req.body.year,

                seats: generateSeats(),

                duration: +req.body.duration,

                image: {

                    data: fs.readFileSync(path.join(__dirname + '/Images/' + req.body.filename)),
                    contentType: 'image/png'
                },

                filename: req.body.filename
            };
            const newMovie = new Movie(obj);
            await newMovie.save();

            res.redirect('/');
        }
        else {

            const name = req.body.name.replaceAll(/\s/g, '');
            const obj = {

                name: name,
                duration: +req.body.duration

            };
            const find = await Movie.find(obj);
            if (find.length != 0) {

                await Movie.deleteOne(find[0]);
                fs.unlinkSync(path.join(__dirname + "/Images/" + find[0].filename));
                req.session.error = { message: 'Movie successfully deleted!' };
                res.redirect('/');

            }
            else if (req.session.error.message === "Incorrect file type") {

                res.redirect('/');

            }
            else {

                req.session.error = { message: 'The movie trying to be deleted does not exist!' };
                res.redirect('/');

            }

        }

});

//app.listen(process.env.PORT, "linserv1.cims.nyu.edu");
app.listen(3000);
