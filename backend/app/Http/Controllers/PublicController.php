<?php namespace App\Http\Controllers;
use App\Models\Record;use Illuminate\Http\Request;use Illuminate\Support\Facades\DB;use Illuminate\Support\Facades\Mail;use Illuminate\Support\Str;use Illuminate\Validation\Rule;use Illuminate\Validation\ValidationException;use Illuminate\Database\QueryException;
class PublicController{
private function q(string $table){return (new Record)->forTable($table)->newQuery();}private function out($data,int $status=200){return response()->json(['data'=>$data],$status);}private function visibleSports(){return $this->q('sports')->where('published',true)->whereIn('category_id',DB::table('sports_categories')->where('published',true)->select('id'));}
public function categories(){return $this->out($this->q('sports_categories')->where('published',true)->orderBy('display_order')->get()->map(function($cat){$cat->sports=$this->visibleSports()->where('category_id',$cat->id)->orderBy('display_order')->get();return $cat;}));}
public function sports(){return $this->out($this->visibleSports()->orderBy('display_order')->get());}public function sport(string $slug)
{
    $sport = $this->visibleSports()->where('slug', $slug)->firstOrFail();
    if (in_array($slug, ['badminton','football','cricket','basketball','skating','dance','music','theatre'], true)) {
        $sport->photos = $this->q('gallery_images')->where('published', true)->where('media_type', 'image')
            ->where(function ($q) use ($slug) {
                $q->where('programme_slug', $slug);
                if ($slug === 'skating') {
                    $q->orWhere(fn ($row) => $row->whereNull('programme_slug')->where('title', 'like', '%skat%'));
                }
            })->orderBy('display_order')->get();
    }
    return $this->out($sport);
}
public function about(){return $this->aboutRecords(false);}
public function homepageMedia(){return $this->aboutRecords(true);}
private function aboutRecords(bool $home){
    $records = $this->q('about_sections')->where('published', true);
    $kinds = ['achievement', 'partner'];
    $home ? $records->whereIn('kind', $kinds) : $records->whereNotIn('kind', $kinds);
    return $this->out($records->orderBy('display_order')->orderBy('id')->get(['id','kind','title','subtitle','body','image_url']));
}
public function gallery(){return $this->out($this->q('gallery_images')->whereNull('programme_slug')->where('published',true)->orderBy('display_order')->get());}public function faqs(){return $this->out($this->q('faqs')->where('published',true)->orderBy('display_order')->get());}public function testimonials(){return $this->out($this->q('testimonials')->where('published',true)->orderBy('display_order')->orderBy('id')->get());}
public function content(string $slug){if($slug==='all')return $this->out(DB::table('website_contents')->pluck('value','slug'));return $this->out($this->q('website_contents')->where('slug',$slug)->firstOrFail());}public function settings(){return $this->out(DB::table('website_settings')->whereIn('key',['phone','email','address','instagram','facebook',...\App\Services\SiteMedia::SLOTS])->pluck('value','key')->merge(FeatureController::flags()));}
public function enquiry(Request $r,string $kind){$table=match($kind){'demo-bookings'=>'demo_bookings','contact-enquiries'=>'contact_enquiries','school-enquiries'=>'school_enquiries',default=>abort(404)};$demo=$kind==='demo-bookings';$rules=['full_name'=>'required|string|min:2|max:100','school_name'=>($kind==='contact-enquiries'?'nullable':'required').'|string|max:150','contact_number'=>['required','regex:/^\+?[0-9\s()-]{7,20}$/'],'email'=>'required|email|max:150','consent'=>'accepted'];if($demo)$rules['sport_id']=['required','integer',Rule::exists('sports','id')->where('published',true)];else $rules['message']='required|string|max:2000';$v=$r->validate($rules);if($demo&&!$this->visibleSports()->where('id',$v['sport_id'])->exists())throw ValidationException::withMessages(['sport_id'=>['This programme is not available.']]);unset($v['consent']);$v['email']=strtolower($v['email']);$hash=hash('sha256',json_encode([$table,$v['email'],preg_replace('/\D/','',$v['contact_number']),$v['sport_id']??null,$v['message']??null,$v['school_name']??null,now()->format('Y-m-d')]));$v['submission_hash']=$hash;$v['consent_at']=now();$v['status']='New';if($demo)$v['booking_reference']='IS-'.now()->format('ymd').'-'.strtoupper(Str::random(10));try{$record=$this->q($table)->newModelInstance()->forceFill($v);$record->save();}catch(QueryException $e){if($this->q($table)->where('submission_hash',$hash)->exists())throw ValidationException::withMessages(['email'=>['A matching request has already been submitted today.']]);throw $e;}
if($email=config('inventive.booking_email')){try{Mail::raw('New '.$kind.' received. Record #'.$record->id.'. Sign in to the admin dashboard for details.',fn($m)=>$m->to($email)->subject('Inventive Sports: New enquiry'));}catch(\Throwable $e){report($e);}}
return $this->out(['id'=>$record->id,'booking_reference'=>$record->booking_reference??null],201);}}
