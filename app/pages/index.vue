<script setup lang="ts">
import Button from "@/components/ui/RedButton.vue";
import CardShowcase from "~/components/index/CardShowcase.vue";
import Faq from "~/components/index/Faq.vue";
import Steps from "~/components/index/Steps.vue";

function loginWithGoogle() {
    window.location.href = '../auth/google'
}
</script>

<template>
    <section class="index">

        <div class="index-text">
            <h2 class="index-title">Surpreenda alguém especial</h2>
                <p class="index-subtitle">
                Crie um card digital com foto, título e mensagem. Compartilhe seu carinho pelo QR code e faça
                    <span class="text-danger"> uma surpresa inesquecível</span>
                </p>

            <Button @click="loginWithGoogle">
                Criar meu card digital agora!
                <div class="btn-gradient-overlay"></div>
            </Button>
        </div>
        <CardShowcase />
    </section>

    <Steps />
    <Faq/>
</template>

<style scoped>

.index {
    background: var(--color-background-cream);
    display: flex;
    height: 80svh;
    flex-direction: column;
    align-items: center;
    gap: 1.5rem;
    padding: 3rem 2rem;
}

.index-text {
    display: flex;
    width: min(100%, 36rem);
    flex-direction: column;
    align-items: start;
    gap: 1rem;
    & .index-title {
        font-size: clamp(1.3rem, 8vw + 0.22rem, 3.5rem);
        color: var(--color-heading);
        font-family: Georgia, "Times New Roman", serif;
        line-height: 1.12;
    }
    & .index-subtitle {
        color: var(--color-text-landing-muted);
        line-height: 1.6;
    }
    & button {
        padding: 3%;
    }
}

.text-danger {
    color: var(--color-brand-wine);
    font-weight: 600;
}

.index :deep(.btn-romantic) {
    background-color: var(--color-brand-wine);
}

.index :deep(.btn-romantic:hover) {
    background-color: var(--color-brand-wine-dark);
}

.btn-gradient-overlay {
    position: absolute;
    inset: 0;
    background: linear-gradient(90deg, rgba(0, 0, 0, 0.1), rgba(0, 0, 0, 0.05));
    transform: translateX(100%);
    transition: transform 0.5s ease;
    border-radius: 0.75rem;
    z-index: 0;
}

.btn-romantic:hover .btn-gradient-overlay {
    transform: translateX(0);
}

@media (min-width: 768px) {
    .index {
        height: auto;
        flex-direction: row;
        justify-content: center;
        gap: clamp(1.5rem, 4vw, 3rem);
        padding: 4rem 1.5rem;
    }

    .index-text {
        width: min(100%, 32rem);
    }

    .index-subtitle {
        max-width: 35rem;
        font-size: 1.2em;
    }
}
</style>