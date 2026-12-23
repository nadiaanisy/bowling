import { motion } from 'motion/react';
import { BookOpen } from 'lucide-react';
import { UseHook } from '../../utils/hooks';
import { Badge } from '../../components/badge';

export default function Hero() {
  const { t } = UseHook();

  return (
    <section className="relative z-10 container mx-auto px-4 py-20 text-center">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.6 }}
        className="space-y-6 max-w-3xl mx-auto"
      >
        <Badge className="gap-2 bg-primary/20 text-primary border-primary/30">
          <BookOpen className="h-3 w-3" />
          {t('LANDING.LEARN_MORE_HERO.BADGE')}
        </Badge>

        <h1 className="text-5xl md:text-6xl font-bold leading-tight">
          {t('LANDING.LEARN_MORE_HERO.HEADING_PREFIX')}{' '}
          {t('SIDEBAR.SYSTEM_NAME')}
          <span className="block gradient-text">
            {t('LANDING.LEARN_MORE_HERO.HEADING_SUFFIX')}
          </span>
        </h1>

        <p className="text-xl text-muted-foreground">
          {t('LANDING.LEARN_MORE_HERO.DESCRIPTION')}
        </p>
      </motion.div>
    </section>
  );
}
