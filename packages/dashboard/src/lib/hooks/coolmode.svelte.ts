export const coolmode = $state({
  enabled: false,
});

export function toggleCoolmode() {
  coolmode.enabled = !coolmode.enabled;
}

export const useCoolmode = () => {
  return {
    coolmode,
    toggleCoolmode,
  };
};
