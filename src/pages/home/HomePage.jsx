import React from 'react';
import BendingPageNav from '../../components/BendingPageNav';
import { ScrollReveal } from '../../components/ScrollReveal';
import ProjectsSection from '../../features/work/ProjectsSection';
import HeroSection from './HeroSection';
import GithubHeatmap from './GithubHeatmap';
import ContactSection from './ContactSection';

export default function HomePage({
  personal,
  projects = [],
  onCopyEmail,
  onNavigateSupport,
  onSelectProject,
  showToast
}) {
  return (
    <>
      {/* Desktop-only Bending Line Section Navigation */}
      <BendingPageNav />

      {/* Hero Section */}
      <HeroSection
        personal={personal}
        onCopyEmail={onCopyEmail}
        onNavigateSupport={onNavigateSupport}
      />

      {/* Open Source Activity (GitHub Heatmap) */}
      <section id="activity" style={{ paddingTop: '4px', paddingBottom: '24px' }}>
        <div className="container">
          <ScrollReveal variant="fade-up" distance={18} duration={0.65}>
            <GithubHeatmap />
          </ScrollReveal>
        </div>
      </section>

      {/* Featured Projects Section */}
      <ProjectsSection
        projects={projects}
        onSelectProject={onSelectProject}
      />

      {/* Experience Timeline (hidden)
      <ExperienceSection experience={portfolioData.experience} />
      */}

      {/* The Collection: Security Research, Milestones & Writing (hidden)
      <TheCollection collection={portfolioData.theCollection} />
      */}

      {/* Contact CTA (Editorial Headline & Graphic Stickers) */}
      <ContactSection
        personal={personal}
        onCopyEmail={onCopyEmail}
        showToast={showToast}
      />
    </>
  );
}
