<script setup>
useHead({
  
});


</script>

<template>
  <NuxtLayout>
    <NuxtPage />
  </NuxtLayout>
</template>

<style>
:root {
  --b-radius: 14px;

  --bg: #1A1A1E;
  --white: #FFF;
  --ruby-red: #8C001D;
  --fuchsia-red: #F52F57;
  --color-background-cream: #FAF6EF;
  --color-background-pink: #FCEDED;
  --color-background-blush: #F6E9E5;
  --color-background-blush-deep: #F2DDDC;
  --color-envelope: #E8C7C7;
  --color-border-soft: #DED6CE;
  --color-heading: #321B24;
  --color-text-landing-muted: #6F6765;
  --color-brand-wine: #90274C;
  --color-brand-wine-dark: #67213E;
  --color-brand-hover: #F7234A;
  --color-brand-action-hover: #D91F48;
  --color-text-primary: #212529;
  --color-text-secondary: #343A40;
  --color-text-body: #495057;
  --color-text-muted: #6C757D;
  --color-neutral-50: #F8F9FA;
  --color-neutral-100: #F1F3F5;
  --color-neutral-200: #E9ECEF;
  --color-neutral-300: #DEE2E6;
  --color-neutral-400: #CED4DA;
  --color-error-background: #F8D7DA;
  --color-error-text: #842029;
  --color-info-background: #CFF4FC;
  --color-info-text: #055160;
  --color-upload-border: #D49AA5;
  --color-upload-background: #FFF8F9;
  --color-button-hover-background: #FFF5F6;
  --color-spinner-track: #F8CBD3;
  --color-black: #000;
  --color-grid-overlay: #FFFFFF08;
}

.fuchsia-red {
  color: var(--fuchsia-red);
}

.ruby-red {
  color: var(--ruby-red);
  text-decoration: none;
}

html, body {
    overflow-x: hidden;
    max-width: 100vw;
}

*{
  margin: 0;
  padding: 0;
  box-sizing: border-box;
  font-family: sans-serif;
  scroll-behavior: smooth;
}
</style>