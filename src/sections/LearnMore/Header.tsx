import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  ChevronDown,
  Trophy,
  Zap,
} from 'lucide-react';

import { UseHook } from '../../utils/hooks';
import { Badge } from '../../components/badge';
import { Button } from '../../components/button';
import { languages } from '../../utils/constants/menu';
import { changeLanguage } from '../../utils/translation';

interface HeaderProps {
  onBack: () => void;
  onGetStarted: () => void;
}

export default function Header({ onBack, onGetStarted }: HeaderProps) {
  const { t, currentLanguage, languageMenuOpen, setLanguageMenuOpen } =
    UseHook();

  const selectedLanguage =
    languages.find((language) => language.code === currentLanguage) ||
    languages[0];

  return (
    <header className="sticky top-0 z-50 border-b border-border/50 glass">
      <div className="container mx-auto px-4 py-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Button
              variant="ghost"
              size="sm"
              onClick={onBack}
              className="gap-2 text-muted-foreground hover:text-foreground"
            >
              <ArrowLeft className="h-4 w-4" />
              {t('COMMON.BACK')}
            </Button>

            <div className="h-5 w-px bg-border" />

            <div className="flex items-center gap-2">
              <div className="relative">
                <Trophy className="h-6 w-6 text-primary" />
                <div className="absolute inset-0 rounded-full bg-primary/50 blur-lg" />
              </div>

              <span className="hidden font-bold gradient-text sm:inline">
                {t('SIDEBAR.SYSTEM_NAME')}
              </span>
            </div>

            <Badge className="hidden border-primary/30 bg-primary/20 text-xs text-primary sm:inline-flex">
              <BookOpen className="mr-1 h-3 w-3" />
              {t('LANDING.LEARN_MORE_HEADER.BADGE')}
            </Badge>
          </div>

          <div className="flex items-center gap-3">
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

            {/* Separator */}
            <span className="h-6 w-px bg-border/60" />

            {/* Get Started */}
            <Button
              onClick={onGetStarted}
              className="gap-2 border-0 bg-gradient-to-r from-purple-500 to-pink-500 text-white shadow-lg shadow-purple-500/30 hover:from-purple-600 hover:to-pink-600"
            >
              <Zap className="h-4 w-4" />
              {t('LANDING.LEARN_MORE_HEADER.GET_STARTED')}
              <ArrowRight className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </div>
    </header>
  );
}
