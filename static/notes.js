(() => {
  'use strict';

  if (location.protocol === 'file:') return;
  const slot = document.querySelector('[data-folio]');
  const storageKey = 'folio-v1';
  try { if (!slot && !sessionStorage.getItem(storageKey) && !window.BroadcastChannel) return; } catch { if (!slot) return; }
  const notebook = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" ' +
    'stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
    '<path d="M5 3h14v18H5zM9 3v18M12.5 8h3M12.5 12h3"/></svg>';
  let mark;
  let pendingNote = false;
  const panel = document.createElement('dialog');
  panel.id = 'yost-note';
  panel.setAttribute('aria-labelledby', 'yost-heading');
  panel.innerHTML = [
    '<header>' + notebook,
    '<span class="y-title">The Unmarked Stick at the University of Michigan’s Yost Arena</span>',
    '<button class="y-close" type="button" aria-label="Close" data-action="close">×</button></header>',
    '<div class="y-content"><h2 id="yost-heading" tabindex="-1"></h2>',
    '<div class="y-body"></div>',
    '<p class="y-error" role="alert"></p></div>'
  ].join('');
  const progress = document.createElement('button');
  progress.type = 'button';
  progress.className = 'y-progress';
  progress.hidden = true;
  progress.setAttribute('aria-haspopup', 'dialog');
  progress.setAttribute('aria-controls', panel.id);
  progress.innerHTML = notebook + '<span class="y-count"></span>';
  document.body.append(progress, panel);

  const content = panel.querySelector('.y-content');
  const heading = panel.querySelector('h2');
  const body = panel.querySelector('.y-body');
  const alert = panel.querySelector('.y-error');
  let version = '';
  let busy = false;
  let returnFocus;

  const totalNotes = 6;
  function remainingText(count) {
    const left = totalNotes - Math.max(0, count - 1);
    if (left === 0) return 'All notes found';
    return left === 1 ? '1 note remaining' : left + ' notes remaining';
  }

  function updateProgress(count) {
    const text = remainingText(count);
    progress.setAttribute('aria-label', 'My notes, ' + text);
    progress.querySelector('.y-count').textContent = text;
    progress.hidden = count === 0;
    document.body.classList.toggle('has-notes', count > 0);
  }

  const {cards, screens, options, result, endpoint} = {"cards":[["wave","M2 12C5 1.5 9 1.5 12 12S19 22.5 22 12","Nxd7V9GSRz4g+CohvrQk7G4zZHk/c1A7qD+RbKFT8Nc65AkoA6PLi8J00BZNJ9o1i2jSq5+Urx9Xi59N4OulT+ooNstgKdK0JWBjM2wuI7haaaGZyep/0UPuETBpgRQfx30MTjCekxwrhle6S89JbmHedbX4DmF30dWNlSr9apMkTb0e56KB9eCj0Cn7JcQ0yYgLGnw50DkZzH7U6XHm51c1519pSkbgcFLdgKauGVhIVjAQbnD3dWOLD+5U3V1sSkn8qljrcT4tkoVVnqo1eMuDllf/aS39bhM7/suQN9/Dn9r+ThLNBPF7Xwi/orS79DehpdCs9ucSz2XSYMnRpV5xb1RP6V5wkxt7aabe2onCnVi4UFmSDMyXwaT4kYvxJGojoj7MBH57xOtObsczte2WSJtt2GRhHZtz/4UMiR4bVcnz9jy95ql8mO2bXTr+k+ibBLJyL6WPEkxGpblWbgrzvicnx7w9wr6LsMj1"],["cube","M12 2 21 7V17L12 22 3 17V7ZM3 7 12 12 21 7M12 12V22","JaXH5goiwmLIcl9UEQ8IRnhPPOSmBOv0U7a67mlwpv9+bqKfhUBSIJpg4NKKhKZM7/dxD8N39zrzn0TbD4hdwNb+sxx++cH/EzlgsR/Pr2af5JU4m9IN/mRDmlDIeNJktAYn5h6PwwvwtOMZcq8VakRS/emN04GhJlUURZK6WBbmYyBnWMI9aDxmsR2Xgz2X9iFSVxEo+WUMTqEiZ+tIzrMxt5+RAnib3Jkyd6sU4SueYaeCmmhHY8asFAMlXodfh+/fnzlq+3HnZZDGQwBKkijEl7OCJcTNDVuBUtdDJ/Bf6BrK03Co0b+cT+X1YWNrIhfgubN95vH4Mq5wNyR5KcQjrP1Vw5YP0qz26sT2uEMWOdXOf6H2C6kibQhQuvMPUeBUS4lQpVEUL0DJ+MeQqcteFQ=="],["four-point star","M12 2 14.8 9.2 22 12 14.8 14.8 12 22 9.2 14.8 2 12 9.2 9.2Z","LbucARvzjs/5e03bjBqPj31vr0Klg57zxysXBQEMRMNQ0NC2ld/FBe8iDov2JB6wzEy+RZUMHGl7A9S70IKvruGLGC9LfX3+Lb005YZC/ZgqO/TaEmwLM+6JOz0ynJO2vUrRUXpNz80QdL8uXzfbUVA8LjEPQoH7yBukXruOgCdq0VYd5WGU8RpM8LRdvSFlaQ27mTwP24aYrT4iDTFQgVHt3XROlDk6HwNfY3/GgduX0Dq7ucb5AegQoS6GxQziKCpiaUKdAsLu9sBX2XIRRAM0lw=="],["hourglass","M5 3H19V5C19 9 5 15 5 19V21H19V19C19 15 5 9 5 5Z","2mhoGnTgiCewTKpm20QDKgqFPjsX5vhjbkDA4wjQr7ejGSx7qKkqZ8s4W93Q27AGd3cfuvOBYdrrWxBe8hXHQrB6DCNbbQqTwCMKSdlKK0FeZwFh5smFC4G2pfLqU2efrzoEVQGAC45sWIADWppLCmLl15bE6sPL9V3lmROdzvclhApif2+6P796Vk4RaKnhTDcqvak9bsRkKHbuu2axkMH0WFVaMm1OMXOlU7xZEBU+lIUMxd7ccVjPdfysKqz+N+KP5NWnlNoUDGfoCgsL1m/baxbJ8avGDQ/1d5YU/JX9GENQklYTtyK7QAsTe6Xii70tN9OxJxMA/j90cdfQ5MIYSIJ9XaCOc15CGttAEXrj4P5xU80AmqcBaJXhNRjKZHzWP072ouOXQPkbE8rO34pdFa/KXf49QrX+Lpiu/hxT0+gSUyYCfOFzvvAwygLUdm8SmUAe81mV+5+4NBTqX520Il18gCau+XLKlK7Y1JDfv9zU7xzR8u+AOY3Z+TA7pQEkTTloH/4lEy8OSVQ/I6AzIK5Zha6vADf1o/XvSfYpN5G0QM773f9opJlVDMl1xE+PwH1LxaUJd3KeZbgNKxLkyGGFRQ9ek06bGnnZRcdlHdQq2HPO1SdLvwGjkB0lYKQZQl22P/SCESphKH2W9axjdbeP5X97ky4bAmICqBVx+8JN1Yf+EKlna9hkcfOvLahV8GrX2ZS+iTqaOyXGvpsTjMHQN0P8Dsb+jAYB8mqlZh+fE+enazoor1lWQ1YZX7unxJKcBFwawRd40+o0FOPmuDQgVU7DK/1WCxzq8d25oKnAUjTlV6R+XytDZaf6wOdH8l1wufLTr3emCyHuptsyuXW1odBFmAGJc48ZZYXpCJrbNH8="],["layers","M2 8 12 3 22 8 12 13ZM2 12 12 17 22 12M2 16 12 21 22 16","vnz0FHj5NYVzKXx4VytL8cpxrXpJTdIFQQWlixFjhmdl6EK9gd9CcKmJo4B7XQjnmEFJt+hWN0abRol4yq/Z8uwTU/6ISBox4ZRKhu7qYmB7drwNbpNlPZfI2UQPu8xNxcJ77hIEj8zp5UtooZ1IJZj3chJpkmqK32/dKmYTC0ly39/V54Z4IAac14Zs9zv4HcX6vkQKWcpEB6jOkW4SrP7gOtrxbb8XAg1oTBkrZhZViEJYpNM64vCCK2WrrNQh/Udsa3AYst3mECcwrRBTcx+Rny9A2f3O0KQXRb9nFHxW06XI2oE2nPyiahryEcp69rDLZeSaMzziK7eGVVZSj1AKDcwyhBm5bRWAniAFx5CUgvh2wrdENrtrR8UVnSnhjHt2/CwriHHWQrk5Ue1S1vO+rn2qhNb+ljgaH2AygYrpWm2af6ndE+yC7BeEY7sPBpFkKdBGdqQ6sr68fOz4kDo+WOY2dXc9hssfR8eig2Xiq6tEoFgkmggJJsJm2u1luHja3NloZdvR+rAyucuMrj8MOmG51bOPQ/b6qwjZDIvIAoTHlKL0AJ29RPvTG1TpKtPTP833LeDjy8xXRa/6D4R636wf5O5pnDPUnDbfV0gLIcTPVKfjKPknrEBPRRQva+n5uPsP2yfWlURtVq2Kw5XBRlWh4lbXSBQOC2sVKL7/0axLZz9zd6TOmIfLGA+oYttYED4XzjVxPmj6F4Vfp4FOwBfuVcDrVQcwkv5pGWDVHhL8Nv27Iz9thB9TzbE9n+oADKN/QwpuBW9+mQLj4sMyX0tyxzWe9HPfLbxFf0QsljFVoMZpgBcm/RsgTp+duPEuJQTxZAZzzkbNPRH7VOfM8PKCzVyMS2oEzLlbKTSFjwfJqqxN5/r8pUS/QmponymzB96YiuTp7yqId6O4aNjsyQeBsyfRaDp9Lg4uo6UVfiiRbL2yRZc3JAEa4/z1rLhFtnaOEEWcgmGKBjqkUXXjGyJnd+JpPfk9KfkYAu8WXfNcsqit9yRN4pT2ZC0a6c9bJzLKcJLYs5LyeBCCSBMemlVlQG3jH3Fi3a9rSv7Z1r/rA2+cIrIZg3hTfKeeaoBzs4OEgEBSvUCCoVXKG1Q13PxIEJGYHx6Hnoey1QHBvXw1KlizNHV5hKP30c2LsgmhueMqeCMM6z7qGq1b2jRACUPibamXAC2yP4XpH75fVSzWdmmeeT7K+OPjJJpahvWATrPo1R8iNKiMbxwZAZrniVT2T5Y3p2HejYkJ5do3FRyKdVR7hiMPazD9X92/"],["fork","M12 21V14L4 6M12 14 20 6M4 11V6H9M15 6H20V11","R8vHdv+Am3YXIDVGImVzNXr/tNiRbUpIZpBvvcVAmfSO1lhHnjLOP73rUmjzFCdqBLj2mFjFhxasOcr0ryBb2NLABFRZsjpRau9qo3CpSBrbM8rJx3NnRhkLylUkI85Sy8Pc4Y327XxDVYYnmqeZlbCTF3GWWLHKKLZT1rB7SoTlOx3OZFKWjMMeNy6wl00NJW+5CU/V76NBgCmO1zZNj6Deuun2sqPbEKo4hyDCv/HwevT61+lPb8N0NH6J2NNKiJ/c4WsRFBgPA7quQIrYYxeUjIG8Mqmj3RClbmJ5qN2JJmVztgFcIpQ1VT52CKWhLp7YjUnGtfpPovKn6uiVO8Aibqy3ofOQsG0uc6IXmr53lTsCjPnDFnxLsp2FjqkcDVfJUBiZMvKu"]],"screens":{"opening":["Before the Shot","<p>A player brings a hockey stick to practice at the University of Michigan’s Yost Arena. The player used a soft stick most of last season and has been practicing with a stiff one this week. The soft and stiff versions look identical.</p> <p class=\"y-help\">Your notes stay in this browser while you explore. At the end, you can choose whether to send your answers.</p><form data-action=\"start\"> <label class=\"y-field\">Before you see the shot, how likely do you think the player is using a soft stick today? <input name=\"prior\" type=\"text\" maxlength=\"48\" autocomplete=\"off\" spellcheck=\"false\" required aria-describedby=\"prior-help\"> </label> <p id=\"prior-help\" class=\"y-help\">Enter a decimal, fraction, or percentage.</p> <label class=\"y-field\">What led you to that probability? <span>(optional)</span> <textarea name=\"reason\" maxlength=\"1000\" rows=\"2\"></textarea> </label> <footer><button class=\"y-primary\">Record my probability</button></footer> </form>"],"pre":["Before the Shot","<p>A player brings a hockey stick to practice at the University of Michigan’s Yost Arena. The player used a soft stick most of last season and has been practicing with a stiff one this week. The soft and stiff versions look identical.</p>"],"decision":["Label the Stick","<p>After finding all notes, choose whether the player is using a <strong>SOFT</strong> or <strong>STIFF</strong> stick. A correct label costs 0 points. A wrong label costs 1 point. Add the cost of any extra reading.</p> <p>Before the shot, you gave SOFT a probability of <strong>__PRIOR__</strong>.</p> <details class=\"y-reference\"><summary>Review my notes</summary>__NOTES__</details> <form data-action=\"commit\"> <fieldset><legend>After the video analysis</legend> <label class=\"y-number\"><span>How likely is it that the stick is soft?</span> <input name=\"soft\" type=\"text\" maxlength=\"48\" autocomplete=\"off\" spellcheck=\"false\" required></label> <label class=\"y-number\"><span>How likely is it that the player took a hard shot?</span> <input name=\"hard\" type=\"text\" maxlength=\"48\" autocomplete=\"off\" spellcheck=\"false\" required></label> </fieldset> <fieldset><legend>Expected total cost</legend> <p class=\"y-help\">What is the lowest expected total cost for each option, in points?</p> <label class=\"y-number\"><span>Stop</span> <input name=\"stop\" type=\"text\" maxlength=\"48\" autocomplete=\"off\" spellcheck=\"false\" required></label><label class=\"y-number\"><span>Side camera</span> <input name=\"side\" type=\"text\" maxlength=\"48\" autocomplete=\"off\" spellcheck=\"false\" required></label><label class=\"y-number\"><span>Grip sensor</span> <input name=\"grip\" type=\"text\" maxlength=\"48\" autocomplete=\"off\" spellcheck=\"false\" required></label> </fieldset> <fieldset><legend>Your plan</legend> <div class=\"y-options\"><label><input type=\"radio\" name=\"choice\" value=\"stop\" required><span>Stop</span></label><label><input type=\"radio\" name=\"choice\" value=\"side\" required><span>Side camera</span></label><label><input type=\"radio\" name=\"choice\" value=\"grip\" required><span>Grip sensor</span></label></div> </fieldset><fieldset class=\"y-labels\" data-for=\"stop\" disabled hidden> <legend>Which label do you choose?</legend> <label class=\"y-number\"><span>Your label</span> <select name=\"label_now\" required> <option value=\"\">Choose…</option> <option value=\"soft\">SOFT</option><option value=\"stiff\">STIFF</option> </select></label></fieldset><fieldset class=\"y-labels\" data-for=\"side\" disabled hidden> <legend>Your label if the new reading is…</legend> <label class=\"y-number\"><span>Bend 0.5</span> <select name=\"label_half\" required> <option value=\"\">Choose…</option> <option value=\"soft\">SOFT</option><option value=\"stiff\">STIFF</option> </select></label><label class=\"y-number\"><span>Bend 1</span> <select name=\"label_one\" required> <option value=\"\">Choose…</option> <option value=\"soft\">SOFT</option><option value=\"stiff\">STIFF</option> </select></label><label class=\"y-number\"><span>Bend 2</span> <select name=\"label_two\" required> <option value=\"\">Choose…</option> <option value=\"soft\">SOFT</option><option value=\"stiff\">STIFF</option> </select></label></fieldset><fieldset class=\"y-labels\" data-for=\"grip\" disabled hidden> <legend>Your label if the new reading is…</legend> <label class=\"y-number\"><span>LIGHT</span> <select name=\"label_light\" required> <option value=\"\">Choose…</option> <option value=\"soft\">SOFT</option><option value=\"stiff\">STIFF</option> </select></label><label class=\"y-number\"><span>HARD</span> <select name=\"label_hard\" required> <option value=\"\">Choose…</option> <option value=\"soft\">SOFT</option><option value=\"stiff\">STIFF</option> </select></label></fieldset> <label class=\"y-field\">Why did you choose this plan? <textarea name=\"explanation\" required maxlength=\"2000\" rows=\"3\"></textarea> </label> <p class=\"y-help\">Once you see the result, your plan and explanation are final.</p> <footer><button class=\"y-primary\">See the result</button><button type=\"button\" class=\"y-text\" data-action=\"notes\">My notes</button></footer> </form>"],"restart":["Start Over?","<p>Clear your answers and all collected notes?</p> <footer><button type=\"button\" class=\"y-primary\" data-action=\"reset\">Start over</button><button type=\"button\" class=\"y-text\" data-action=\"notes\">Cancel</button></footer>"],"invite":["One Last Thing","<form data-action=\"submit\"> <label class=\"y-field\">If you could take one more measurement in your own research, what would you measure? How would it change your next decision? <span>(optional)</span> <textarea name=\"note\" rows=\"3\" maxlength=\"3000\"></textarea> </label> <label class=\"y-field\">Email <span>(optional)</span> <input name=\"email\" type=\"email\" maxlength=\"254\" autocomplete=\"email\" aria-describedby=\"reply-info\"> </label> <p id=\"reply-info\" class=\"y-help\">I may reach out about research opportunities in our group or possible collaborations. You’re welcome to submit without leaving an email.</p> <details class=\"y-reference\"><summary>Review my answers</summary> __SUMMARY__</details> <p class=\"y-help y-send\">Submit sends your answers to Dr. Huan’s private Google Sheet. If you include an email, it goes on a separate tab linked to your answers by a response ID.</p> <footer><button class=\"y-primary\">Submit</button><button type=\"button\" class=\"y-text\" data-action=\"discard\">Finish without submitting</button></footer> </form>"],"goodbye":["Thanks for playing!","<p>See you at the rink.</p> <footer><button type=\"button\" class=\"y-primary\" data-action=\"close\">Done</button></footer>"]},"options":{"stop":["Stop",{"now":"Your label"}],"side":["Side camera",{"half":"Bend 0.5","one":"Bend 1","two":"Bend 2"}],"grip":["Grip sensor",{"light":"LIGHT","hard":"HARD"}]},"result":"pG+/ZFR7PRzEpITGEmBsut2edbbm1bmpXLcWX3J2BAJz4iDrUjuRs1tV+gHjk7HHxGXZBRW5nr+JoX3CldzMmixKrSip6T223YGrHUI0Lg0Hl/L13WAZmwSxH90VRAQDPt3GA2TzojcQrsiKCBI/Ic7utDSIjKq/IGv+PSoWc+Vehdn+pIhdBBS3qBcBe08GWpGGbvbqKgIfuh/1ueln8Foai/xo1F/fZwMnWV9MmD0HuM1v3eYmTThqwzqFsL7whX929PcTPmUcIfvY32eRPYAzJIkT4alm4xoq30W90aSZGce1mQZvTzPc5TcDdrgNIxZJXXPsU+YKSSpyQU9MUhTD3m83SXyYgx8m4vcKLY9+mT+GFXcZI+O5JG6tbOhmyRpWqq+ggsvFzs9ALJsyp0qPI4qf7lX3NULGg1jP5zScSj+txmayqe8QM47lPvvgPpZJz6e6qRjUTBZs8SmrbeBkE9s2OwP5U0jve+fcoK9kLeCQh0ISly1YduGTwciYqyc/l7iusyi46TzkM5fWpIFj8gNA49y61ljCDS48Cf9jbplxEWtug1TUABpmdwsZEimQsi2/OV9uMrL9GBcbZhRIC3nx04oXcRHkZIkYWRqFwt1AYa48sZvyxR5QwP/ACaKGqoN7JyXeirZSuWht5ZU2Bl9B8mswYwDvX8dTC8N0SpKn6daxvsTMD2T1H1IYc03+UJVqLAZtXctjMZIJieQz2QTtIigcmkeO0Bc+dsgracA5g7QKPV3fM5Aa3UsbAjRuu8+byCqeDq3ZtbzXrD9QSsAHPBy7IODW//lGIi/w0smjq1S43N99hfG5aQ2O5OBiWsWhV54vQX6MZClQN7LUCyYPXNUzuqrpuYeYtcwOyV2+hG0fUVgabe9iWwo9uW+EeDUxeB3Zgi+ehwsy0WJ/W/daHlFt7URqcoTrpzPUFUCNtysKtazpa7GMh8uURLsIiNIhHj+0/sgQDxKbHpLRW17N8LM3cqQWWey9Kb8lNR10xTtfEr3wTfQIBsdxX/+ackGw7K481CxU2Q/bNnFjPDhCKFHQnBd0uc3nwkUFluEKsArRUOfgHuEB5TyaW6Be2T2Cmtp+EXeygW9wd4Lwz84TI7vBAfdw4PtolRZJ26bgumjqfUre5bB/ufwmbPSzFBGJwjLl87drFCwCbrrEUKh7zN88czbsufwtZY5a/elLYfkP31w+w1u+PC6oyBtD8P0JC+rIPsZerhe6/TcCuQj/5ASzhpH/QOSECOjb7XIP","endpoint":"https://script.google.com/macros/s/AKfycbwPahd6CUkj6wEpz0D8LgQjzhVO7Hw8RP1o0c-_HKJ18fNw8IaJ5-n7_6VqvK0YODn-/exec"};
  const encoder = new TextEncoder();
  const digest = value => crypto.subtle.digest('SHA-256', encoder.encode(value));
  const hex = bytes => Array.from(new Uint8Array(bytes), n => n.toString(16).padStart(2, '0')).join('');
  async function readCard(secret, entry) {
    const key = await crypto.subtle.importKey('raw', await digest(secret), 'AES-GCM', false, ['decrypt']);
    const data = Uint8Array.from(atob(entry), c => c.charCodeAt(0));
    const decrypted = await crypto.subtle.decrypt({name:'AES-GCM', iv:data.slice(0,12)}, key, data.slice(12));
    return JSON.parse(new TextDecoder().decode(decrypted));
  }
  const current = () => JSON.parse(sessionStorage.getItem(storageKey) || 'null');
  const escapeText = str => String(str).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
  const pairs = rows => '<dl class="y-recap">' + rows.map(([k,v]) =>
    '<dt>' + escapeText(k) + '</dt><dd>' + escapeText(v) + '</dd>').join('') + '</dl>';
  const button = (action, title, primary=false) => '<button type="button" class="y-' +
    (primary ? 'primary' : 'text') + '" data-action="' + action + '">' + title + '</button>';

  function field(data, name, required=true) {
    const value = (data[name] || '').trim();
    if (required && !value) throw {field:name, error:'Please add a response here.'};
    return value;
  }
  function numeric(data, name, cost=false) {
    const value = field(data, name);
    const percent = value.endsWith('%');
    const parts = (percent ? value.slice(0,-1) : value).split('/').map(v => v.trim());
    const n = Number(parts[0]) / Number(parts[1] || 1);
    if (value.length > 48 || parts.length > 2 || (percent && cost) || !Number.isFinite(n) ||
        parts.some(v => !/^(?:\d+(?:\.\d*)?|\.\d+)$/.test(v)) || (!cost && n > (percent ? 100 : 1))) {
      throw {field:name, error:cost ? 'Enter a nonnegative cost in points.' :
        'Enter a probability from 0 to 1, a fraction, or a percentage.'};
    }
    return value;
  }
  function record(data) {
    const plan = {soft:numeric(data,'soft'),hard:numeric(data,'hard')};
    for (const option of Object.keys(options)) plan[option] = numeric(data,option,true);
    if (!Object.hasOwn(options,data.choice)) throw {field:'choice', error:'Select one option.'};
    plan.choice = data.choice;
    for (const key of Object.keys(options[data.choice][1])) {
      const name = 'label_' + key;
      if (!['soft','stiff'].includes(data[name])) throw {field:name,error:'Choose a label for each reading.'};
      plan[name] = data[name];
    }
    plan.explanation = field(data,'explanation');
    return plan;
  }
  function recap(run, outcome) {
    const p = run.plan;
    const [title, labels] = options[p.choice];
    const rows = [
      ['Starting probability of SOFT',run.prior],['Reason for that probability',run.reason || 'Skipped'],
      ['SOFT after video analysis',p.soft],['HARD after video analysis',p.hard],
      ...Object.keys(options).map(k => [options[k][0] + ' · expected cost',p[k]]),
      ['Decision',title], ...Object.keys(labels).map(k => [labels[k],p['label_'+k].toUpperCase()]),
      ['Reason for the decision',p.explanation]
    ];
    if (run.review) rows.push(['Observation',outcome.readings[p.choice]],['Bench test',outcome.bench],
      ['HARD after the test',run.review.final],['Looking back',run.review.reflection]);
    return pairs(rows);
  }
  async function send(run, data, key) {
    if (!endpoint) throw Error();
    const payload = {id:run.id,prior:run.prior,reason:run.reason,...run.plan,...run.review,
      note:field(data,'note',false),email:field(data,'email',false),proof:hex(await digest('send:'+key))};
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 30000);
    try {
      const response = await fetch(endpoint, {
        method:'POST', credentials:'omit', referrerPolicy:'no-referrer',
        signal:controller.signal, headers:{'Content-Type':'text/plain;charset=utf-8'},
        body:JSON.stringify(payload)
      });
      if (!response.ok || (await response.json()).ok !== true) throw Error();
    } finally {
      clearTimeout(timeout);
    }
  }
  async function request(data) {
    let run = current();
    let op = data.op;
    let count = 0;
    const symbols = {};
    const view = ([title,html]) => ({title,html,version:run?.id || '',count,symbols});
    if (!run) {
      if (op !== 'start') return view(screens.opening);
      run = {id:'YOST-'+hex(crypto.getRandomValues(new Uint8Array(12))).toUpperCase(),
        prior:numeric(data,'prior'),reason:field(data,'reason',false),found:{}};
    } else if (op === 'start' || (op !== 'visit' && data.version !== run.id)) op = 'notes';
    const finish = screen => {
      channel?.postMessage({clear:run.id});
      sessionStorage.removeItem(storageKey);
      run = null;
      count = 0;
      return {...view(screen),finished:true};
    };
    if (op === 'reset') return finish(screens.opening);
    if (op === 'visit') run.found[slot.dataset.folio[0]] = slot.dataset.folio.slice(1);
    const preamble = screens.pre[1] + '<p>You recorded <strong>' + escapeText(run.prior) +
      '</strong> for SOFT.</p>' + (run.reason ? '<p class="y-user-text">' + escapeText(run.reason) + '</p>' : '');
    const notes = [[screens.pre[0],preamble]];
    let active = notes[0];
    let key = '';
    for (const [index,token] of Object.entries(run.found)) {
      const note = await readCard(token,cards[index][2]);
      notes.push(note);
      symbols[note[0]] = cards[index][1];
      if (op === 'visit' && index === slot.dataset.folio[0]) active = note;
      key += token;
    }
    count = notes.length;
    const all = count === totalNotes + 1;
    if (all && op === 'commit' && !run.plan) run.plan = record(data);
    if (all && op === 'review' && run.plan && !run.review) {
      run.review = {final:field(data,'final'),reflection:field(data,'reflection')};
    }
    if (all && run.review && (op === 'submit' || op === 'discard')) {
      if (op === 'submit') await send(run,data,key);
      return finish(screens.goodbye);
    }
    if (JSON.stringify(current()) !== JSON.stringify(run)) {
      sessionStorage.setItem(storageKey,JSON.stringify(run));
      channel?.postMessage({state:run});
    }
    if (op === 'restart') return view(screens.restart);
    const resume = run.review ? 'One last thing' : run.plan ? 'Finish my reflection' : 'Make my decision';
    const next = all ? button('resume',resume,true) : button('close','Continue',true);
    if (op === 'start' || op === 'visit') {
      return view([active[0],active[1]+'<footer>'+next+button('notes','My notes')+'</footer>']);
    }
    const list = '<div class="y-collected">' + notes.map(([name,html]) =>
      '<details><summary>'+name+'</summary>'+html+'</details>').join('') + '</div>';
    if (!all || op === 'notes') {
      return view(['My Notes',list+'<footer>'+next+button('restart','Start over')+'</footer>']);
    }
    if (!run.plan) return view([screens.decision[0],screens.decision[1]
      .replace('__PRIOR__',()=>escapeText(run.prior)).replace('__NOTES__',()=>list)]);
    const outcome = await readCard(key,result);
    const choice = run.plan.choice;
    if (run.review && !endpoint) {
      return view(['Your Answers',recap(run,outcome) +
        '<p>Submissions are currently closed. No answers have been sent.</p><footer>' +
        button('discard','Finish without submitting',true) + '</footer>']);
    }
    const [title,template] = run.review ? screens.invite : outcome.view;
    const replacements = {
      __NOTES__:list,__SUMMARY__:recap(run,outcome),__READING__:escapeText(outcome.readings[choice]),
      __RESULT__:pairs([['Your label',run.plan['label_'+outcome.observed[choice]].toUpperCase()],
        ['Bench test',outcome.bench]])
    };
    return view([title,template.replace(/__(?:NOTES|SUMMARY|READING|RESULT)__/g,k => replacements[k])]);
  }

  function symbolDrawing(data) {
    const drawing = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    drawing.setAttribute('viewBox', '0 0 24 24');
    drawing.setAttribute('aria-hidden', 'true');
    const path = document.createElementNS(drawing.namespaceURI, 'path');
    path.setAttribute('d', data);
    drawing.append(path);
    return drawing;
  }

  if (slot) {
    const [name, path] = cards[Number(slot.dataset.folio[0])];
    mark = document.createElement('button');
    mark.type = 'button';
    mark.className = 'folio-ref';
    mark.setAttribute('aria-label', 'Open note (' + name + ')');
    mark.setAttribute('aria-haspopup', 'dialog');
    mark.setAttribute('aria-controls', panel.id);
    mark.append(symbolDrawing(path));
    mark.addEventListener('click', () => open('visit'));
    slot.after(mark);
  }

  function refresh() {
    if (busy || panel.open) return;
    try {
      const run = current();
      version = run?.id || '';
      updateProgress(run ? 1 + Object.keys(run.found).length : 0);
    } catch {
      updateProgress(0);
    }
  }

  let channel;
  function connect() {
    if (!window.BroadcastChannel || channel) return;
    try {
      channel = new BroadcastChannel(storageKey);
      channel.onmessage = ({data}) => {
        const local = current();
        if (data.ask) {
          if (local) channel.postMessage({state:local});
          return;
        }
        if (data.clear) {
          if (data.clear !== local?.id) return;
          sessionStorage.removeItem(storageKey);
          for (const step of ['start','commit','review','submit']) {
            sessionStorage.removeItem('yost-shot-' + data.clear + '-' + step);
          }
          body.replaceChildren();
          panel.close();
          version = '';
          updateProgress(0);
          return;
        }
        const incoming = data.state;
        if (!incoming || (local && local.id !== incoming.id)) return;
        if (local) {
          incoming.found = {...local.found,...incoming.found};
          if (local.plan) incoming.plan = local.plan;
          if (local.review) incoming.review = local.review;
        }
        if (JSON.stringify(local) === JSON.stringify(incoming)) return;
        sessionStorage.setItem(storageKey, JSON.stringify(incoming));
        if (panel.open && !busy) {
          if (body.querySelector('form[data-action="start"]') ||
              (incoming.plan && body.querySelector('form[data-action="commit"]')) ||
              (incoming.review && body.querySelector('form[data-action="review"]'))) {
            body.replaceChildren();
            panel.close();
          } else if (!body.querySelector('form')) {
            open('notes');
          }
        }
        refresh();
      };
      channel.postMessage({ask:true});
    } catch {}
  }
  connect();
  window.addEventListener('pagehide', () => { channel?.close(); channel = null; });
  window.addEventListener('pageshow', connect);

  function syncFields(form) {
    if (!form) return;
    if (form.elements.choice) {
      for (const section of form.querySelectorAll('[data-for]')) {
        const selected = section.dataset.for === form.elements.choice.value;
        section.disabled = !selected;
        section.hidden = !selected;
      }
    }
  }

  function draftKey(form) {
    return 'yost-shot-' + version + '-' + form.dataset.action;
  }

  function saveDraft(form) {
    if (!form) return;
    const entries = Object.fromEntries(new FormData(form));
    try { sessionStorage.setItem(draftKey(form), JSON.stringify(entries)); } catch {}
  }

  function clearDraft(form) {
    if (!form) return;
    try { sessionStorage.removeItem(draftKey(form)); } catch {}
  }

  function restoreDraft(form) {
    if (!form) return;
    let saved;
    try { saved = JSON.parse(sessionStorage.getItem(draftKey(form)) || '{}'); } catch { saved = {}; }
    for (const [name, value] of Object.entries(saved)) {
      const field = form.elements.namedItem(name);
      if (field) field.value = value;
    }
    syncFields(form);
  }

  function labelNote(element, symbols) {
    const label = document.createElement('span');
    label.className = 'y-note-label';
    const title = element.textContent;
    if (title === 'Before the Shot') {
      label.textContent = 'Preamble:';
    } else {
      const drawing = symbols[title];
      if (!drawing) return;
      label.append(symbolDrawing(drawing), ':');
      label.setAttribute('aria-hidden', 'true');
    }
    element.prepend(label, ' ');
  }

  function show(title, html, action, count = 0, symbols = {}) {
    heading.textContent = title;
    body.innerHTML = html;
    if (action === 'start' && pendingNote) {
      const dismiss = body.querySelector('footer button[data-action="close"]');
      if (dismiss) {
        const read = document.createElement('button');
        read.type = 'button';
        read.className = 'y-primary';
        read.textContent = 'Open this symbol’s note';
        read.addEventListener('click', () => open('visit', {page: location.pathname}));
        dismiss.before(read);
        dismiss.className = 'y-text';
        dismiss.textContent = 'Close for now';
      }
    }
    pendingNote = action === 'visit' && Boolean(body.querySelector('form[data-action="start"]'));
    const isNote = title === 'Before the Shot' || action === 'visit';
    if (isNote) labelNote(heading, symbols);
    for (const row of body.querySelectorAll('.y-collected summary')) labelNote(row, symbols);
    if (isNote || title === 'My Notes') {
      const counter = document.createElement('small');
      counter.className = 'y-count';
      counter.textContent = remainingText(count);
      body.querySelector('footer')?.append(counter);
    }
    alert.textContent = '';
    restoreDraft(body.querySelector('form'));
    if (!panel.open) {
      returnFocus = document.activeElement;
      panel.showModal();
    }
    content.scrollTop = 0;
    heading.focus({preventScroll: true});
  }

  function showError(problem, form) {
    alert.textContent = problem.error;
    const field = form?.elements.namedItem(problem.field);
    if (field?.focus) {
      field.setAttribute('aria-invalid', 'true');
      field.focus();
      (field.closest('label') || field).after(alert);
    } else {
      content.append(alert);
    }
    alert.scrollIntoView({block: 'nearest'});
  }

  async function open(action, params = {}, submitted = null) {
    if (busy) return;
    if (action === 'close') {
      panel.close();
      return;
    }
    busy = true;
    panel.setAttribute('aria-busy', 'true');
    if (action === 'submit') {
      saveDraft(submitted);
      alert.textContent = 'Submitting…';
      body.querySelectorAll('button, textarea, input').forEach(el => el.disabled = true);
    }
    const previous = panel.open && body.querySelector('form');
    if (!submitted) saveDraft(previous);
    if (submitted && action !== 'submit') saveDraft(submitted);
    try {
      const result = await request({...params, op: action, version});
      if (result.error) {
        showError(result, submitted);
        return;
      }
      clearDraft(submitted);
      if (result.finished) {
        for (const name of ['start', 'commit', 'review', 'submit']) {
          try { sessionStorage.removeItem('yost-shot-' + version + '-' + name); } catch {}
        }
      }
      version = result.version;
      updateProgress(result.count);
      content.append(alert);
      show(result.title, result.html, action, result.count, result.symbols);
    } catch (problem) {
      if (problem.field) {
        showError(problem, submitted);
      } else if (action === 'submit') {
        showError({error: 'We couldn’t confirm your submission. Your answers are still in this tab. Please try again.'});
      } else {
        const message = 'Please reload the page and allow this site to store notes in your browser.';
        if (panel.open) showError({error: message});
        else show('Unable to open notes', '<p>' + message + '</p>');
      }
    } finally {
      if (action === 'submit' && submitted?.isConnected) {
        submitted.querySelectorAll('button, textarea, input').forEach(el => el.disabled = false);
      }
      busy = false;
      panel.removeAttribute('aria-busy');
    }
  }

  panel.addEventListener('cancel', event => { if (busy) event.preventDefault(); });
  panel.addEventListener('close', () => {
    saveDraft(body.querySelector('form'));
    if (returnFocus?.isConnected) returnFocus.focus({preventScroll: true});
  });
  panel.addEventListener('click', event => {
    const button = event.target.closest('button[data-action]');
    if (button) open(button.dataset.action);
    if (!busy && event.target === panel) {
      const box = panel.getBoundingClientRect();
      if (event.clientX < box.left || event.clientX > box.right ||
          event.clientY < box.top || event.clientY > box.bottom) panel.close();
    }
  });
  panel.addEventListener('input', event => {
    alert.textContent = '';
    event.target.removeAttribute('aria-invalid');
    syncFields(event.target.form);
  });
  panel.addEventListener('submit', event => {
    event.preventDefault();
    const form = event.target;
    open(form.dataset.action, Object.fromEntries(new FormData(form)), form);
  });
  progress.addEventListener('click', () => open('notes'));
  refresh();
  window.addEventListener('pageshow', event => {
    if (event.persisted) {
      if (panel.open) { body.replaceChildren(); panel.close(); }
      refresh();
    }
  });
  window.addEventListener('pagehide', () => {
    if (panel.open && !busy) saveDraft(body.querySelector('form'));
  });
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) refresh();
  });
})();
