/* Progressive enhancement; both forms still work with native submit controls. */
document.querySelectorAll('[data-friend-map-submit]').forEach(input=>{
  input.addEventListener('change',()=>{
    if(input.form?.requestSubmit)input.form.requestSubmit();
  });
});
