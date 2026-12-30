import { connectDB } from '@/../server/utils/mongoose';
import { User } from '@/../server/models/user';

export default defineOAuthGoogleEventHandler({
  async onSuccess(event, { user, tokens }) {
    await connectDB()
    await User.findOneAndUpdate(
      { googleId: user.sub },
      {
        $set: {
          email: user.email,
          urlPic: user.picture,
          name: String(user.name).trim(),
        },
      },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    )

    await replaceUserSession(event, {
      user: {
        id: user.sub,
        email: user.email,
        urlPic: user.picture,
        name: String(user.name).trim(),
      },
    });

    return sendRedirect(event, "/dashboard");
  },

  onError(event, error) {
    console.error('Erro no login:', error);
    return sendRedirect(event, "/");
  },
});