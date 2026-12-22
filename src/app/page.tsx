import { cookies } from 'next/headers';
import { AiringStrip } from '@/components/AiringStrip';
import { ContinueWatchingRail } from '@/components/ContinueWatchingRail';
import { EditorialFeatureBanner } from '@/components/EditorialFeatureBanner';
import { FreeShowcaseBento } from '@/components/FreeShowcaseBento';
import { HeroSpotlight } from '@/components/HeroSpotlight';
import { MediaRail } from '@/components/MediaRail';
import { ProviderSetupCard } from '@/components/ProviderSetupCard';
import { getHomeCatalog } from '@/lib/catalog';

export const dynamic = 'force-dynamic';

export default async function HomePage() {
  const cookieStore = await cookies();
  const region = cookieStore.get('cinetra_region')?.value || process.env.DEFAULT_WATCH_REGION || 'US';
  const language = cookieStore.get('cinetra_lang')?.value || 'en-US';

  const { heroItems, featuredPlayable, airingToday, sections } = await getHomeCatalog({
    region,
    language,
  });

  const earlyIds = new Set(['official-anime-streams', 'trending-anime']);
  const earlySections = sections.filter((s) => earlyIds.has(s.id));
  const lateSections = sections.filter((s) => !earlyIds.has(s.id));

  // Pick a distinct playable or top title for the mid-page cinema interlude
  const featureInterludeItem =
    featuredPlayable[2] ?? featuredPlayable[0] ?? heroItems[1] ?? heroItems[0];

  const renderSection = (section: (typeof sections)[number]) => {
    if (section.requiresKey) {
      return (
        <ProviderSetupCard
          key={section.id}
          title={section.title}
          provider={section.requiresKey}
        />
      );
    }

    return (
      <MediaRail
        key={section.id}
        title={section.title}
        subtitle={section.subtitle}
        items={section.items}
        viewAllHref={section.viewAllHref}
      />
    );
  };

  return (
    <div>
      <HeroSpotlight items={heroItems} />

      <ContinueWatchingRail />

      <FreeShowcaseBento items={featuredPlayable} />

      {earlySections.map(renderSection)}

      <EditorialFeatureBanner item={featureInterludeItem} />

      <AiringStrip items={airingToday} />

      {lateSections.map(renderSection)}
    </div>
  );
}
