# chap.sh N : өмнөх бүлгүүдийг контекст болгон N-р бүлгийг 2 хэсгээр бичүүлнэ
N=$1; P=$((N-1))
python3 - "$N" <<'PY'
import sys,json
n=int(sys.argv[1]); st='/home/user/soa-lab07-khangarid/anhnii-hair/story/'
prev=''.join(open(f'{st}s1c{i}.txt',encoding='utf-8').read()+'\n\n' for i in range(1,n))
hist=[{'role':'user','content':'Өмнөх бүлгүүд (батлагдсан, тасралтгүй үргэлжлүүл, тэмдэг ба сонголтуудыг дурс):\n\n'+prev},{'role':'assistant','content':'Ойлголоо. Өмнөх бүлгүүдийг уншлаа.'}]
json.dump(hist,open(f'h{n}.json','w'),ensure_ascii=False)
PY
python3 gen.py gemini-3.5-flash p1_$N.txt "$N-р бүлгийн ЭХНИЙ ХАГАСЫГ бич: id s1c${N}_01-ээс эхэлж, 90–110 мөр, 3 сонголт (1 нь 💎), [хувцас] мөч энэ хагаст. Харилцан яриа дэлгэрэнгүй, амьд, инээдтэй байг. Хагасын төгсгөлд сүүлийн үзэгдэл «-> s1c${N}_mid» гэж дуусна. [бүлэг дуусав] бүү бич. Тайлан бүү бич." h$N.json
python3 gen.py gemini-3.5-flash p2_$N.txt "Одоо $N-р бүлгийн ХОЁР ДАХЬ ХАГАСЫГ бич: «#scene s1c${N}_mid»-ээс эхэлж, 90–110 мөр, 3 сонголт, өмнөх бүлгийн тэмдгийг дурсах 1 [нөхцөл], хүчтэй cliffhanger, [бүлэг дуусав]-аар төгсгө. Эхний хагасын id-уудыг давтахгүй. Тайлан бүү бич." h$N.json
python3 - "$N" <<'PY'
import sys,re
n=sys.argv[1]
a=open(f'p1_{n}.txt',encoding='utf-8').read(); b=open(f'p2_{n}.txt',encoding='utf-8').read()
b=b[b.find('#scene'):]  # хоёр дахь хагасын гарчгийг хасна
cut=b.find('[бүлэг дуусав]'); b=b[:cut+len('[бүлэг дуусав]')]+'\n'
a=re.sub(r'\n-{3,}.*$', '', a, flags=re.S).replace('```','')
a=re.sub(r'\s*\((?:1|2)-р хагас\)', '', a)
# бусад бүлгийн id-г энэ бүлгийнх болгоно
a=re.sub(r's1c(?!'+n+r'_)\d+_', 's1c'+n+'_', a); b=re.sub(r's1c(?!'+n+r'_)\d+_', 's1c'+n+'_', b)
open(f'/home/user/soa-lab07-khangarid/anhnii-hair/story/s1c{n}.txt','w',encoding='utf-8').write(a.strip()+'\n\n'+b.replace('```',''))
PY
python3 /home/user/soa-lab07-khangarid/anhnii-hair/tools/parse.py /home/user/soa-lab07-khangarid/anhnii-hair/story/s1c$N.txt | head -20
