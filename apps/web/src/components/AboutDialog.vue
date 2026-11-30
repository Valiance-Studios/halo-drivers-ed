<template>
  <Dialog
    :visible="visible"
    header="About Halo Drivers Ed"
    modal
    dismissable-mask
    :draggable="false"
    class="about-dialog"
    :style="{width: 'min(30rem, calc(100vw - 2rem))'}"
    @update:visible="$emit('update:visible', $event)"
  >
    <p class="about-dialog__text">
      A Halo-themed driver's education app. Students take courses in UNSC and Covenant vehicles, book lessons with
      instructors such as Master Chief and the Arbiter, and earn a certificate for each course they complete.
      Instructors mark each skill, leave notes and sign lessons off.
    </p>
    <p class="about-dialog__text">
      It is a portfolio project built with Vue, TypeScript and PrimeVue on Firebase Hosting, a Hono API on Cloud Run,
      and PostgreSQL.
    </p>
    <a
      class="about-dialog__link"
      :href="repositoryUrl"
      target="_blank"
      rel="noopener"
    >
      <i
        class="pi pi-github"
        aria-hidden="true"
      />
      View the source on GitHub
    </a>
  </Dialog>
</template>

<script lang="ts">
import {defineComponent} from 'vue';

/** Briefly explains the app and links to its source. */
export default defineComponent({
  name: 'AboutDialog',
  props: {
    visible: {type: Boolean, required: true},
  },
  emits: ['update:visible'],
  data() {
    return {repositoryUrl: 'https://github.com/Valiance-Studios/halo-drivers-ed'};
  },
});
</script>

<style lang="scss" scoped>
.about-dialog {
  &__text {
    margin: 0 0 1rem;
    line-height: 1.5;
  }

  &__link {
    display: inline-flex;
    gap: 0.5rem;
    align-items: center;
    font-weight: 600;
  }
}
</style>
