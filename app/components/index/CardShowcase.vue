<script setup lang="ts">
import QrLogo from '../ui/Qr-logo.vue';
</script>

<template>
    <section class="card-showcase">
        <div class="gift-scene">
            <div class="envelope-flap" aria-hidden="true"></div>
            <div class="envelope-back" aria-hidden="true"></div>

            <div class="gift-items">
                <div class="photo-frame">
                    <img class="product-image"
                        src="https://lh3.googleusercontent.com/aida-public/AB6AXuDOVsgIRih-wqvq8NyQRuDxN6C9aN_lpi2Ub53oi9yddD3PFmaeQ3PJuRBOihXSVWuQIytwLEXAewZDIN8KkngEN9dtjTbpbyAjnrWQRBItFzBOpnMFdtdv-7fG_JkgEB77_2J14gn3hja3A2XEROL6sefKzutqMLUfSN_YujaK-FtPnBleEJACIfQbpGpyibUJ4dPDwG54MicP0tUNnqp08Q9Hz91tF2EjOVyIT5UezDTpZ5ash1quGzQDGlfGhkSsbTmiKTbr7vk"
                        alt="Foto de casal feliz" />
                </div>
                <QrLogo class="gift-qr" />
            </div>

            <div class="envelope-front" aria-hidden="true"></div>
        </div>

        <h3 class="product-title">seu presente digital</h3>

        <p class="product-description">
            Uma foto e uma mensagem para transformar carinho em lembrança.
        </p>
    </section>
</template>

<style scoped>
.card-showcase {
    width: min(100%, 320px);
    margin-top: 0;
}

.gift-scene {
    position: relative;
    height: 236px;
}

.envelope-flap {
    position: absolute;
    z-index: 0;
    right: 10%;
    bottom: 68px;
    left: 10%;
    height: 100px;
    background: var(--color-envelope);
    clip-path: polygon(0 100%, 50% 0, 100% 100%);
}

.envelope-back {
    position: absolute;
    z-index: 1;
    right: 10%;
    bottom: 0;
    left: 10%;
    height: 100px;
    border: 1px solid var(--color-border-soft);
    border-radius: 0.35rem 0.35rem 0.75rem 0.75rem;
    background: var(--color-background-blush-deep);
    box-shadow: 0 0.5rem 1rem rgba(50, 27, 36, 0.12);
}

.gift-items {
    position: absolute;
    z-index: 2;
    right: 0;
    bottom: 40px;
    left: 0;
    display: flex;
    align-items: flex-end;
    justify-content: center;
    gap: 0.5rem;
}

.photo-frame {
    position: relative;
    flex: 0 0 142px;
    padding: 0.4rem 0.4rem 1.15rem;
    transform: rotate(-6deg) translateY(-2px);
    border-radius: 0.15rem;
    background: white;
    box-shadow: 0 0.5rem 1rem rgba(50, 27, 36, 0.2);
}

.gift-qr {
    flex: 0 0 94px;
    transform: rotate(5deg) translateY(-10px);
}

.gift-qr :deep(.qr-wrapper) {
    margin-top: 0;
}

.gift-qr :deep(.qr-box) {
    width: 94px;
    height: 94px;
    padding: 0.55rem;
}

.envelope-front {
    position: absolute;
    z-index: 3;
    right: 10%;
    bottom: 0;
    left: 10%;
    height: 100px;
    background: var(--color-envelope);
    clip-path: polygon(0 0, 50% 72%, 100% 0, 100% 100%, 0 100%);
}

.product-image {
    display: block;
    width: 100%;
    aspect-ratio: 1;
    object-fit: cover;
}

.product-title {
    margin-top: 0.5rem;
    color: var(--color-heading);
    font-family: Georgia, "Times New Roman", serif;
    font-size: 1.25rem;
    text-align: center;
}

.product-description {
    max-width: 28ch;
    margin: 0.5rem auto;
    color: var(--color-text-landing-muted);
    font-size: 0.9rem;
    line-height: 1.5;
    text-align: center;
}
</style>