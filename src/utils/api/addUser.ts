import { toast } from 'sonner';
import { NewUser } from '../interfaces';
import { catchError } from '../functions/toasts';
import { supabase } from '../supabase/supabaseClient';
import { errorToastStyle } from '../constants/toast-styles';

/* Creates a new user account and handles duplicate usernames and errors. */
export const addUser = async (
  name: string,
  username: string,
  password: string,
): Promise<NewUser | null> => {
  try {
    const { data, error } = await supabase.functions.invoke(
      'signup-with-username',
      {
        body: {
          name: name.trim(),
          username: username.trim(),
          password,
        },
      },
    );

    if (error || !data?.profile) {
      const message =
        data?.error ?? error?.message ?? 'Unable to create account.';

      toast.error(message, errorToastStyle);
      return null;
    }

    return data.profile as NewUser;
  } catch (err) {
    catchError('Signup failed: ', err);
    toast.error(
      'Unable to create account right now. Please try again.',
      errorToastStyle,
    );
    return null;
  }
};
