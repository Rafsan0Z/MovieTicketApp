import mongoose from 'mongoose';
import mongooseSlugPlugin from 'mongoose-slug-plugin';

mongoose.connect('mongodb+srv://mrz281:arVdsphgfK7U1LOf@amclite.bnmcjry.mongodb.net/final-project?retryWrites=true&w=majority&appName=AMCLite');

const UserSchema = new mongoose.Schema({

    username: { type: String, requied: true },
    password: { type: String, required: true },
    email: { type: String, required: true },

    movieWatched: { type: Number, required: true, min: 0 },
    movieList: {

        type: [{
            Movie: { type: String },
            Seat: { type: String },
            Date: {type: Date}
        }]

    }

    //movieWatched: { type: mongoose.Types.ObjectId, ref: 'Movie' }

});

const MovieSchema = new mongoose.Schema({

    name: { type: String, required: true },
    rated: { type: String, required: true },
    releaseDate: { type: Date, required: true },

    seats: { type: [String] },

    duration: { type: Number, required: true }, // time in minutes
    image: { data: Buffer, contentType: String }, // this part is experimental
    filename: {type: String, required: true}

});

const FeedBackSchema = new mongoose.Schema({

    user: { type: mongoose.Types.ObjectId, ref: 'User' },
    feedback: { type: String, required: true }

});

UserSchema.plugin(mongooseSlugPlugin, { tmpl: '<%=username%>' });

mongoose.model('User', UserSchema);
mongoose.model('Movie', MovieSchema);
mongoose.model('Feedback', FeedBackSchema);
