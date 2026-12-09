/* المكان الوحيد اللي بيتغير لما ننقل البيانات على السيرفر.
   backend: 'local' (المتصفح) أو 'supabase' أو 'firebase'.
   المفاتيح دي عامة بطبيعتها (بتتحط في المتصفح)، الحماية بتيجي من الـRLS أو القواعد،
   ومفتاح service_role / admin SDK عمره ما يتحط هنا. */
window.HZ_CONFIG = {
  backend: 'supabase',

  supabase: {
    url: 'https://rmhnydmevfwsjdsvssjb.supabase.co',
    anonKey: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InJtaG55ZG1ldmZ3c2pkc3Zzc2piIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTY4MTQ4OTksImV4cCI6MjExMjM5MDg5OX0._WJ33Ab4L34tWYqJaRmIr6dn68KOfhEVqNgiK56mzyM'
  },

  firebase: {
    apiKey: '',
    authDomain: '',
    projectId: '',
    appId: ''
  }
};
