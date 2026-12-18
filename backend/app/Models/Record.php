<?php namespace App\Models;
use Illuminate\Database\Eloquent\Model;
class Record extends Model{protected $guarded=['id','created_at','updated_at'];public function forTable(string $table):self{$this->setTable($table);return $this;}protected function casts():array{return ['published'=>'boolean','show_on_about'=>'boolean','rating'=>'integer','display_order'=>'integer'];}}
