/* المكان الوحيد اللي بيتغير لما ننقل البيانات على السيرفر.
   backend: 'local' (المتصفح) أو 'supabase' أو 'firebase'.
   المفاتيح دي عامة بطبيعتها (بتتحط في المتصفح)، الحماية بتيجي من الـRLS أو القواعد،
   ومفتاح service_role / admin SDK عمره ما يتحط هنا. */
window.HZ_CONFIG = {
  backend: 'local',

  supabase: {
    url: '',        // https://xxxxx.supabase.co
    anonKey: ''     // المفتاح العام (anon public)
  },

  firebase: {
    apiKey: '',
    authDomain: '',
    projectId: '',
    appId: ''
  }
};
