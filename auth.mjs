import bcrypt from 'bcryptjs';
import mongoose from 'mongoose';

const User = mongoose.model('User');

const startAuthenticatedSession = (req, user) => {

    return new Promise((fulfill, reject) => {

        req.session.regenerate((err) => {

            if (!err) {

                req.session.user = user;
                fulfill(user);

            }
            else reject(err);

        });
    });
};

const endAuthenticatedSession = req => {

    return new Promise((fulfill, reject) => {

        req.session.destroy(err => err ? reject(err) : fulfill(null));

    });
};

const register = (username, email, password) => {

    return new Promise(async (fulfill, reject) => {

        let tooShort = false;

        if (username.length < 8) {

            tooShort = true;
            //add username too short reject message
            console.log("Username too short");
            reject({ message: 'Username too short' });
        }
        if (password.length < 8) {

            tooShort = true;
            //add password too short reject message
            console.log("Password too short");
            reject({ message: 'Password too short' });
           
        }

        const check = await User.find({ username: username }).exec();

        if (check.length != 0) {

            //reject with user already exists message
            console.log("Username already exists");
            reject({ message: 'Username already exists' });
        }
        else {
            const salt = bcrypt.genSaltSync(10);
            password = bcrypt.hashSync(password, salt);

            if (tooShort) reject({ message: 'Username and/or Password is too short' });
            else {
                try {

                    const Add = new User({
                        username: username,
                        password: password,
                        email: email,

                        movieWatched: 0,
                        movieList: []

                    });
                    await Add.save();
                    fulfill(Add);
                }
                catch (err) {

                    //handle error messages in the future
                    console.log("Something went wrong");
                    reject(err);

                }
            }
        }
    });
}

const login = (username, password) => {

    return new Promise(async (fulfill, reject) => {

        const find = await User.find({ username: username });
        if (find.length == 0) {

            //reject with user not find message
            console.log("This user does not exist");
            reject({ message: 'This user does not exist' });

        }
        else {

            const user = await User.findOne({ username: username }).exec();
            const match = bcrypt.compareSync(password, user.password);

            if (!match) {

                //reject with password mismatch
                console.log("Incorrect password");
                reject({ message: 'Incorrect password' });

            }
            else fulfill(user);

        }
    });

}

export {

    startAuthenticatedSession,
    endAuthenticatedSession,
    register,
    login


};