import {
  useEffect,
  useRef
} from 'react';
import {
  Trophy,
  Lock,
  ArrowLeft,
  User,
  Eye,
  EyeOff,
  Loader2,
  ChevronDown,
} from 'lucide-react';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '../../components/card';
import { toast } from 'sonner';
import { motion } from 'motion/react';
import { UseHook } from '../../utils/hooks';
import { Input } from '../../components/input';
import { Label } from '../../components/label';
import { Button } from '../../components/button';
import { languages } from '../../utils/constants/menu';
import { changeLanguage } from '../../utils/translation';
import { errorToastStyle } from '../../utils/constants/toast-styles';
import { handleLoginSubmit } from '../../utils/functions/handlers/LoginSubmit';
import { handleSignupSubmit } from '../../utils/functions/handlers/SignupSubmit';
import { getUsernameValidationError } from '../../utils/functions/validation-errors/Username';
import { getPasswordValidationError } from '../../utils/functions/validation-errors/Password';
import { getSignupNameValidationError } from '../../utils/functions/validation-errors/SignupName';
import { getPasswordStrength } from '../../utils/functions/validation-errors/PasswordStrength';
import { getConfirmPasswordValidationError } from '../../utils/functions/validation-errors/ConfirmPassword';

interface LoginProps {
  onBack?: () => void;
}

export default function Login({ onBack }: LoginProps) {
  const {
    t,
    currentLanguage,
    languageMenuOpen,
    setLanguageMenuOpen,
    login,
    Username,
    Password,
    loading: Loading,
    setUsername,
    setPassword,
    setLoading,
    showPassword,
    setShowPassword,
    fieldErrors,
    setFieldErrors,
    sessionExpired,
    signupMode,
    setSignupMode,
    signupName,
    setSignupName,
    signupNameError,
    setSignupNameError,
    confirmPassword,
    setConfirmPassword,
    confirmPasswordError,
    setConfirmPasswordError,
  } = UseHook();

  const translateError = (error: string) => (error ? t(error) : '');

  const selectedLanguage =
    languages.find((language) => language.code === currentLanguage) ||
    languages[0];

  // Synchronous guard prevents two submissions before React updates loading state.
  const isSubmittingRef = useRef(false);

  const isSignupValid = Boolean(
    !getSignupNameValidationError(signupName) &&
    !getUsernameValidationError(Username) &&
    !getPasswordValidationError(Password) &&
    confirmPassword.length > 0 &&
    !getConfirmPasswordValidationError(Password, confirmPassword),
  );

  const isLoginValid = Boolean(
    !getUsernameValidationError(Username) &&
    !getPasswordValidationError(Password),
  );

  useEffect(() => {
    if (sessionExpired) {
      toast.error(t('AUTH.LOGIN.SESSION_EXPIRED'), errorToastStyle);
    }
  }, [sessionExpired, t]);

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-background via-background to-purple-950/20 relative overflow-hidden">
      <div className="absolute top-4 left-4 right-4 z-50 flex items-center justify-between">
        {/* Back to landing button */}
        {onBack && (
          <Button
            variant="ghost"
            onClick={() => {
              setUsername('');
              setPassword('');
              setShowPassword(false);
              setFieldErrors({ username: '', password: '' });
              setSignupName('');
              setConfirmPassword('');
              setSignupNameError('');
              setConfirmPasswordError('');
              setSignupMode(false);
              onBack();
            }}
            className="gap-2 text-muted-foreground hover:text-foreground"
          >
            <ArrowLeft className="h-4 w-4" />
            {t('AUTH.LOGIN.BACK_TO_HOME')}
          </Button>
        )}

        {/* Language Selector */}
        <div className="relative">
          <Button
            variant="outline"
            size="sm"
            onClick={() => setLanguageMenuOpen((prev) => !prev)}
            aria-label={t('LANGUAGE.SELECT_LANGUAGE')}
            aria-expanded={languageMenuOpen}
            className="inline-flex h-9 items-center justify-center gap-2 border-white/10 bg-white/[0.03] px-3"
          >
            <span className="text-sm font-semibold">
              {selectedLanguage.code.toUpperCase()}
            </span>

            <ChevronDown
              className={`h-4 w-4 text-muted-foreground transition-transform ${
                languageMenuOpen ? 'rotate-180' : ''
              }`}
            />
          </Button>

          {languageMenuOpen && (
            <div className="absolute right-0 top-full z-[100] mt-2 w-48 rounded-xl border border-violet-300/10 bg-[#171220] p-1.5 shadow-xl shadow-black/30">
              {languages.map((language) => {
                const active = currentLanguage === language.code;

                return (
                  <button
                    key={language.code}
                    type="button"
                    disabled={!language.available}
                    onClick={() => {
                      if (!language.available) return;

                      changeLanguage(language.code);
                      setLanguageMenuOpen(false);
                    }}
                    className={`flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left text-sm transition ${
                      active
                        ? 'bg-violet-500/15 text-white'
                        : language.available
                          ? 'text-slate-300 hover:bg-white/5 hover:text-white'
                          : 'cursor-not-allowed text-slate-500'
                    }`}
                  >
                    <span className="flex-1">{language.name}</span>

                    {language.available ? (
                      active && <span className="text-violet-400">✓</span>
                    ) : (
                      <span className="whitespace-nowrap rounded-md bg-white/5 px-1.5 py-1 text-[9px] font-semibold uppercase tracking-wide text-slate-500">
                        {t('COMMON.STATUS.COMING_SOON')}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </div>
      {/* Animated background elements */}
      <div className="fixed inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-20 left-10 w-72 h-72 bg-purple-500/10 rounded-full blur-3xl animate-float" />
        <div
          className="absolute bottom-20 right-10 w-96 h-96 bg-cyan-500/10 rounded-full blur-3xl animate-float"
          style={{ animationDelay: '1s' }}
        />
      </div>

      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.5 }}
        className="relative z-10 w-full max-w-[560px] px-4"
      >
        <Card className="w-full glass border-border/50 shadow-2xl shadow-purple-500/20">
          <CardHeader className="text-center space-y-4">
            <motion.div
              initial={{ scale: 0 }}
              animate={{ scale: 1 }}
              transition={{ delay: 0.2, type: 'spring', stiffness: 200 }}
              className="mx-auto"
            >
              <div className="relative inline-block">
                <div className="absolute inset-0 blur-xl bg-primary/50 rounded-full" />
                <div className="relative bg-gradient-to-br from-purple-500 to-pink-500 p-4 rounded-2xl">
                  <Trophy className="h-12 w-12 text-white" />
                </div>
              </div>
            </motion.div>
            <div>
              <CardTitle className="text-3xl gradient-text">
                {t('SIDEBAR.SYSTEM_NAME')}
              </CardTitle>
              <CardDescription className="mt-2">
                {signupMode
                  ? t('AUTH.LOGIN.SIGNUP_DESCRIPTION')
                  : t('AUTH.LOGIN.LOGIN_DESCRIPTION')}
              </CardDescription>
            </div>
          </CardHeader>
          <CardContent>
            <form
              onSubmit={(e) =>
                signupMode
                  ? handleSignupSubmit(
                    e,
                    signupName,
                    Username,
                    Password,
                    confirmPassword,
                    setLoading,
                    setFieldErrors,
                    setSignupNameError,
                    setConfirmPasswordError,
                    () => {
                      setSignupMode(false);
                      setSignupName('');
                      setSignupNameError('');
                      setPassword('');
                      setConfirmPassword('');
                      setConfirmPasswordError('');
                      setFieldErrors({ username: '', password: '' });
                    },
                    isSubmittingRef,
                    t,
                  )
                  : handleLoginSubmit(
                    e,
                    login,
                    Username,
                    Password,
                    setLoading,
                    setFieldErrors,
                    isSubmittingRef,
                    t,
                  )
              }
              className="space-y-4"
              noValidate
            >
              <div className="space-y-2">
                {signupMode && (
                  <>
                    <Label
                      htmlFor="signup-name"
                      className="flex items-center gap-2"
                    >
                      <User className="h-4 w-4" />
                      {t('AUTH.LOGIN.NAME')}
                    </Label>
                    <Input
                      id="signup-name"
                      type="text"
                      placeholder={t('AUTH.LOGIN.ENTER_NAME')}
                      value={signupName}
                      onChange={(event) => {
                        const value = event.target.value;
                        setSignupName(value);
                        setSignupNameError(getSignupNameValidationError(value));
                      }}
                      autoComplete="name"
                      aria-invalid={Boolean(signupNameError)}
                      aria-describedby={
                        signupNameError ? 'signup-name-error' : undefined
                      }
                      disabled={Loading}
                      className="bg-input-background border-border/50"
                    />
                    {signupNameError && (
                      <p
                        id="signup-name-error"
                        className="text-sm text-destructive"
                      >
                        {translateError(signupNameError)}
                      </p>
                    )}
                  </>
                )}
                <Label htmlFor="username" className="flex items-center gap-2">
                  <User className="h-4 w-4" />
                  {t('AUTH.LOGIN.USERNAME')}
                </Label>
                <Input
                  id="username"
                  type="text"
                  placeholder={t('AUTH.LOGIN.ENTER_USERNAME')}
                  value={Username}
                  onChange={(e) => {
                    const value = e.target.value;
                    setUsername(value);
                    setFieldErrors((currentErrors) => ({
                      ...currentErrors,
                      username: getUsernameValidationError(value),
                    }));
                  }}
                  autoComplete="username"
                  aria-invalid={Boolean(fieldErrors.username)}
                  aria-describedby={
                    fieldErrors.username ? 'username-error' : undefined
                  }
                  disabled={Loading}
                  className="bg-input-background border-border/50"
                />
                {fieldErrors.username && (
                  <p id="username-error" className="text-sm text-destructive">
                    {translateError(fieldErrors.username)}
                  </p>
                )}
              </div>

              <div className="space-y-2">
                <Label htmlFor="password" className="flex items-center gap-2">
                  <Lock className="h-4 w-4" />
                  {t('AUTH.LOGIN.PASSWORD')}
                </Label>
                <div className="relative">
                  <Input
                    id="password"
                    type={showPassword ? 'text' : 'password'}
                    placeholder={t('AUTH.LOGIN.ENTER_PASSWORD')}
                    value={Password}
                    onChange={(e) => {
                      const value = e.target.value;
                      setPassword(value);
                      setFieldErrors((currentErrors) => ({
                        ...currentErrors,
                        password: getPasswordValidationError(value),
                      }));
                      if (signupMode) {
                        setConfirmPasswordError(
                          getConfirmPasswordValidationError(
                            value,
                            confirmPassword,
                          ),
                        );
                      }
                    }}
                    autoComplete={
                      signupMode ? 'new-password' : 'current-password'
                    }
                    aria-invalid={Boolean(fieldErrors.password)}
                    aria-describedby={
                      fieldErrors.password ? 'password-error' : undefined
                    }
                    disabled={Loading}
                    className="bg-input-background border-border/50 pr-11"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((visible) => !visible)}
                    aria-label={
                      showPassword
                        ? t('AUTH.LOGIN.HIDE_PASSWORD')
                        : t('AUTH.LOGIN.SHOW_PASSWORD')
                    }
                    className="absolute inset-y-0 right-2 flex items-center rounded-md p-2 text-muted-foreground hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    disabled={Loading}
                  >
                    {showPassword ? (
                      <Eye className="h-4 w-4" />
                    ) : (
                      <EyeOff className="h-4 w-4" />
                    )}
                  </button>
                </div>
                {fieldErrors.password && (
                  <p id="password-error" className="text-sm text-destructive">
                    {translateError(fieldErrors.password)}
                  </p>
                )}
                {signupMode && Password && (
                  <p className="text-xs text-muted-foreground">
                    {t('AUTH.LOGIN.PASSWORD_STRENGTH')}:{' '}
                    <span className="font-medium">
                      {t(getPasswordStrength(Password))}
                    </span>
                  </p>
                )}
              </div>
              {signupMode && (
                <div className="space-y-2">
                  <Label
                    htmlFor="confirm-password"
                    className="flex items-center gap-2"
                  >
                    <Lock className="h-4 w-4" />
                    {t('AUTH.LOGIN.ENTER_CONFIRM_PASSWORD')}
                  </Label>
                  <Input
                    id="confirm-password"
                    type={showPassword ? 'text' : 'password'}
                    placeholder={t('AUTH.LOGIN.CONFIRM_PASSWORD')}
                    value={confirmPassword}
                    onChange={(event) => {
                      const value = event.target.value;
                      setConfirmPassword(value);
                      setConfirmPasswordError(
                        getConfirmPasswordValidationError(Password, value),
                      );
                    }}
                    autoComplete="new-password"
                    aria-invalid={Boolean(confirmPasswordError)}
                    aria-describedby={
                      confirmPasswordError
                        ? 'confirm-password-error'
                        : undefined
                    }
                    disabled={Loading}
                  />
                  {confirmPasswordError && (
                    <p
                      id="confirm-password-error"
                      className="text-sm text-destructive"
                    >
                      {translateError(confirmPasswordError)}
                    </p>
                  )}
                </div>
              )}
              <Button
                type="submit"
                disabled={
                  Loading || (signupMode ? !isSignupValid : !isLoginValid)
                }
                className="w-full bg-gradient-to-r from-purple-500 to-pink-500 hover:from-purple-600 hover:to-pink-600 text-white border-0 shadow-lg shadow-purple-500/50"
              >
                {Loading ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    {signupMode
                      ? t('AUTH.LOGIN.CREATING_ACCOUNT')
                      : t('AUTH.LOGIN.LOGGING_IN')}
                  </>
                ) : signupMode ? (
                  t('AUTH.LOGIN.CREATE_ACCOUNT')
                ) : (
                  t('AUTH.LOGIN.LOGIN_BUTTON')
                )}
              </Button>
              <Button
                type="button"
                variant="link"
                className="w-full"
                disabled={Loading}
                onClick={() => {
                  setSignupMode((mode) => !mode);
                  setUsername('');
                  setSignupName('');
                  setFieldErrors({ username: '', password: '' });
                  setSignupNameError('');
                  setPassword('');
                  setConfirmPassword('');
                  setConfirmPasswordError('');
                  setShowPassword(false);
                }}
              >
                {signupMode
                  ? t('AUTH.LOGIN.ALREADY_HAVE_ACCOUNT')
                  : t('AUTH.LOGIN.NEED_ACCOUNT')}
              </Button>
            </form>
          </CardContent>
        </Card>
      </motion.div>
    </div>
  );
}
