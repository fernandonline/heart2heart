<template>
  <header ref="headerElement" class="navbar">
    <div class="container-fluid">

      <NuxtLink to="/" class="navbar-brand" @click="closeMenu">
        <img src="@/../public/h2h-logo.svg" alt="" width="48" height="35"/>
        <span> Heart2Heart </span>
      </NuxtLink>

      <button
        class="menu-toggle"
        :class="{ 'is-open': menuOpen }"
        type="button"
        :aria-expanded="menuOpen"
        aria-controls="header-navigation"
        :aria-label="menuOpen ? 'Fechar menu' : 'Abrir menu'"
        @click="toggleMenu"
      >
        <span></span>
        <span></span>
        <span></span>
      </button>

      <nav id="header-navigation" class="navbar-nav" :class="{ 'is-open': menuOpen }">
        <NuxtLink v-if="loggedIn" class="nav-link" to="/dashboard" @click="closeMenu">Dashboard</NuxtLink>
        <NuxtLink class="nav-link" href="#" @click="closeMenu">Como funciona?</NuxtLink>
        <NuxtLink class="nav-link" href="#" @click="closeMenu">F.A.Q</NuxtLink>

        <div v-if="!loggedIn" class="header-action">
          <Button class="header-button" @click="loginWithGoogle">Minha conta</Button>
        </div>

        <div v-if="loggedIn" class="header-user-info">
          <span>Olá {{ user.name }}</span>
          <img
            v-if="user?.urlPic"
            :src="user.urlPic"
            :alt="`Foto de perfil de ${user.name}`"
            width="35"
            height="35"
            style="border-radius:50%;"
          />
          <Button class="header-button" @click="userLogout">Sair</Button>
        </div>
      </nav>
    </div>

  </header>
</template>

<style scoped>
.navbar {
  position: relative;
  z-index: 1000;
  box-sizing: border-box;
  width: 100%;
  padding: .8em 1em;
  background: var(--ruby-red);
  color: var(--white);
}

.container-fluid {
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.menu-toggle {
  display: flex;
  position: relative;
  width: 44px;
  height: 44px;
  align-items: center;
  justify-content: center;
  border: 0;
  background: transparent;
  color: inherit;
  cursor: pointer;
}

.menu-toggle span {
  position: absolute;
  width: 24px;
  height: 2px;
  background: currentColor;
  transition: transform .2s ease, opacity .2s ease;
}

.menu-toggle span:first-child {
  transform: translateY(-7px);
}

.menu-toggle span:last-child {
  transform: translateY(7px);
}

.menu-toggle.is-open span:first-child {
  transform: rotate(45deg);
}

.menu-toggle.is-open span:nth-child(2) {
  opacity: 0;
}

.menu-toggle.is-open span:last-child {
  transform: rotate(-45deg);
}

.navbar-brand {
  cursor: pointer;
  display: flex;
  align-items: center;
  font-size: calc(1.275rem + 0.3vw);
  font-weight: bold;
  gap: .5em;
  color: inherit;
  text-decoration: none;
}

.navbar-nav {
  display: none;
  position: absolute;
  top: 100%;
  left: 0;
  box-sizing: border-box;
  width: 100%;
  padding: .5em 1em 1em;
  flex-direction: column;
  align-items: center;
  gap: .5em;
  background: var(--ruby-red);
}

.navbar-nav.is-open {
  display: flex;
}

.nav-link {
  width: 100%;
  padding: .75em 0;
  color: var(--white);
  cursor: pointer;
  text-decoration: none;
  font-size: 1em;
}

.header-action {
  width: 100%;
}

.header-button {
  background: transparent;
  border: 2px solid var(--white);
  padding: .5em 1em;
  border-radius: var(--b-radius);
  font-size: 1em;
  width: 100%;
}

.header-user-info {
  display: flex;
  align-items: center;
  gap: .5em;
  font-size: 1em;
}

@media (min-width: 768px) {
  .navbar {
    padding: .8em 2em;
  }

  .menu-toggle {
    display: none;
  }

  .navbar-nav {
    display: flex;
    position: static;
    width: auto;
    padding: 0;
    flex-direction: row;
    gap: 1em;
    background: transparent;
  }

  .nav-link {
    width: auto;
    padding: 0;
  }

  .header-action {
    width: auto;
  }

  .header-button {
    width: auto;
    margin-left: 1em;
  }
}
</style>

<script setup>
import { onMounted, onUnmounted, ref } from 'vue'
import { isNavigationFailure } from 'vue-router'
import Button from '@/components/ui/Button.vue'

const { user, loggedIn, clear } = useUserSession();
const headerElement = ref(null)
const menuOpen = ref(false)

function closeMenu() {
  menuOpen.value = false
}

function toggleMenu() {
  menuOpen.value = !menuOpen.value
}

function handleOutsideClick(event) {
  if (event.target instanceof Node && !headerElement.value?.contains(event.target)) {
    closeMenu()
  }
}

onMounted(() => document.addEventListener('click', handleOutsideClick))
onUnmounted(() => document.removeEventListener('click', handleOutsideClick))

async function userLogout() {
  closeMenu()
  const navigation = await navigateTo('/')
  if (navigation === false || (navigation && isNavigationFailure(navigation))) {
    return
  }

  await clear()
}

function loginWithGoogle() {
  closeMenu()
  window.location.href = '/auth/google'
}

</script>